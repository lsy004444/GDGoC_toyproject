package com.daebangeo.domain.listing.service;

import com.daebangeo.domain.listing.dto.ListingDto.*;
import com.daebangeo.domain.listing.entity.*;
import com.daebangeo.domain.listing.repository.ListingRepository;
import com.daebangeo.domain.review.repository.ReviewRepository;
import com.daebangeo.domain.review.repository.ReviewUnlockRepository;
import com.daebangeo.domain.user.entity.Campus;
import com.daebangeo.domain.user.entity.User;
import com.daebangeo.domain.user.repository.UserRepository;
import com.daebangeo.global.exception.CustomException;
import com.daebangeo.global.exception.ErrorCode;
import com.daebangeo.global.util.GeoUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.daebangeo.domain.ai.service.AiService;
import com.daebangeo.domain.listing.entity.AiStatus;
import com.daebangeo.domain.listing.entity.ListingLike;
import com.daebangeo.domain.listing.repository.ListingLikeRepository;
import com.daebangeo.domain.listing.dto.ListingDto.LikeResponse;

import java.util.Comparator;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ListingService {

    private static final int MAX_LIST = 200;

    private final ListingRepository listingRepository;
    private final UserRepository userRepository;
    private final ReviewRepository reviewRepository;
    private final ReviewUnlockRepository reviewUnlockRepository;
    private final AiService aiService;
    private final ListingLikeRepository listingLikeRepository;

    // 7. 등록
    @Transactional
    public SaveResponse create(Long userId, CreateRequest req) {
        if (req.moveInDate() == null && !req.moveInImmediately())
            throw new CustomException(ErrorCode.INVALID_INPUT);

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CustomException(ErrorCode.UNAUTHORIZED));
        int walk = GeoUtils.walkMinutes(req.campus(), req.lat(), req.lng());

        Listing listing = Listing.builder()
                .user(user).title(req.title()).type(req.type())
                .deposit(req.deposit()).rent(req.rent())
                .moveInDate(req.moveInDate()).moveInImmediately(req.moveInImmediately())
                .address(req.address()).lat(req.lat()).lng(req.lng())
                .campus(req.campus()).walkMinutes(walk)
                .description(req.description()).contactLink(req.contactLink())
                .tags(req.tags())
                .build();
        listing.replaceImages(req.images());
        listingRepository.save(listing);

        // AI 필터링: 결과가 오면 저장, 실패하면 OK 그대로
        var similar = listingRepository.findTop20ByCampusAndIdNotOrderByIdDesc(req.campus(), listing.getId());
        var result = aiService.checkListing(listing, similar);
        if (result != null && result.verdict() != null) {
            // ai_reasons 컬럼이 JSON 타입이라 JSON 배열로 저장
            String reasons = result.reasons() == null ? "[]" : result.reasons().stream()
                    .map(r -> "{\"code\":\"" + jsonEscape(r.code()) + "\",\"message\":\"" + jsonEscape(r.message()) + "\"}")
                    .collect(java.util.stream.Collectors.joining(",", "[", "]"));
            listing.applyAiResult(AiStatus.valueOf(result.verdict()), reasons);
        }

        return new SaveResponse(listing.getId(), walk);
    }

    // 8. 수정
    @Transactional
    public SaveResponse update(Long userId, Long listingId, UpdateRequest req) {
        Listing listing = getOwnedListing(userId, listingId);

        listing.update(req.title(), req.type(), req.deposit(), req.rent(), req.moveInDate(),
                req.moveInImmediately(), req.description(), req.contactLink(), req.tags());
        if (req.images() != null) listing.replaceImages(req.images());

        // 위치나 캠퍼스가 바뀌면 도보 시간 다시 계산
        if (req.lat() != null || req.lng() != null || req.campus() != null || req.address() != null) {
            String address = req.address() != null ? req.address() : listing.getAddress();
            double lat = req.lat() != null ? req.lat() : listing.getLat();
            double lng = req.lng() != null ? req.lng() : listing.getLng();
            Campus campus = req.campus() != null ? req.campus() : listing.getCampus();
            listing.updateLocation(address, lat, lng, campus, GeoUtils.walkMinutes(campus, lat, lng));
        }
        return new SaveResponse(listing.getId(), listing.getWalkMinutes());
    }

    // 20. 삭제 (후기·열람 기록도 같이)
    @Transactional
    public void delete(Long userId, Long listingId) {
        Listing listing = getOwnedListing(userId, listingId);
        reviewUnlockRepository.deleteByListingId(listingId);
        reviewRepository.deleteByListingId(listingId);
        listingLikeRepository.deleteByListingId(listingId);
        listingRepository.delete(listing);
    }

    // 5. 목록
    public ListResponse getList(Campus campus, double swLat, double swLng, double neLat, double neLng,
                                List<ListingType> types, Integer rentMin, Integer rentMax,
                                Integer depositMin, Integer depositMax, ListingSort sort) {
        List<Listing> found = listingRepository.findInBounds(
                swLat, swLng, neLat, neLng, ListingStatus.ACTIVE, AiStatus.HIDDEN);

        Comparator<Listing> comparator = switch (sort) {
            case LATEST -> Comparator.comparing(Listing::getId).reversed();
            case PRICE -> Comparator.comparingInt(Listing::getRent).thenComparingInt(Listing::getDeposit);
            default -> Comparator.comparingDouble(l -> GeoUtils.distanceFromGate(campus, l.getLat(), l.getLng()));
        };

        List<ListItem> items = found.stream()
                .filter(l -> types == null || types.isEmpty() || types.contains(l.getType()))
                .filter(l -> rentMin == null || l.getRent() >= rentMin)
                .filter(l -> rentMax == null || l.getRent() <= rentMax)
                .filter(l -> depositMin == null || l.getDeposit() >= depositMin)
                .filter(l -> depositMax == null || l.getDeposit() <= depositMax)
                .sorted(comparator)
                .limit(MAX_LIST)
                .map(ListItem::from)
                .toList();
        return new ListResponse(items.size(), items);
    }

    // 6. 상세
    public DetailResponse getDetail(Long userId, Long listingId) {
        Listing l = listingRepository.findById(listingId)
                .orElseThrow(() -> new CustomException(ErrorCode.NOT_FOUND));
        boolean isMine = userId != null && l.isOwner(userId);

        return new DetailResponse(
                l.getId(), l.getTitle(), l.getType(), l.getStatus(),
                l.getDeposit(), l.getRent(), l.getMoveInDate(), l.isMoveInImmediately(),
                l.getImages().stream().map(ListingImage::getUrl).toList(),
                List.copyOf(l.getTags()), l.getDescription(),
                GeoUtils.round3(l.getLat()), GeoUtils.round3(l.getLng()),
                l.getCampus(), l.getWalkMinutes(), userId != null ? l.getContactLink() : null,   // 연락 링크는 로그인한 학생에게만
                l.getAiStatus(), l.getAiReasons(),
                reviewRepository.countByListingId(listingId),
                new Writer(l.getUser().getId(), l.getUser().getNickname(), true),
                isMine, userId != null && listingLikeRepository.existsByUserIdAndListingId(userId, listingId),
                l.getCreatedAt());
    }

    // 찜하기 (이미 찜했으면 그대로)
    @Transactional
    public LikeResponse like(Long userId, Long listingId) {
        if (!listingLikeRepository.existsByUserIdAndListingId(userId, listingId)) {
            User user = userRepository.findById(userId)
                    .orElseThrow(() -> new CustomException(ErrorCode.UNAUTHORIZED));
            Listing listing = listingRepository.findById(listingId)
                    .orElseThrow(() -> new CustomException(ErrorCode.NOT_FOUND));
            listingLikeRepository.save(new ListingLike(user, listing));
        }
        return new LikeResponse(true);
    }

    // 찜 취소
    @Transactional
    public LikeResponse unlike(Long userId, Long listingId) {
        listingLikeRepository.findByUserIdAndListingId(userId, listingId)
                .ifPresent(listingLikeRepository::delete);
        return new LikeResponse(false);
    }

    // 21. 거래 상태 변경 (작성자만)
    @Transactional
    public StatusResponse changeStatus(Long userId, Long listingId, ListingStatus status) {
        if (status == null) throw new CustomException(ErrorCode.INVALID_INPUT);
        Listing listing = getOwnedListing(userId, listingId);
        listing.changeStatus(status);
        return new StatusResponse(listing.getId(), listing.getStatus());
    }

    private Listing getOwnedListing(Long userId, Long listingId) {
        Listing listing = listingRepository.findById(listingId)
                .orElseThrow(() -> new CustomException(ErrorCode.NOT_FOUND));
        if (!listing.isOwner(userId)) throw new CustomException(ErrorCode.FORBIDDEN);
        return listing;
    }

    private static String jsonEscape(String s) {
        if (s == null) return "";
        return s.replace("\\", "\\\\").replace("\"", "\\\"")
                .replace("\n", "\\n").replace("\r", "").replace("\t", " ");
    }
}