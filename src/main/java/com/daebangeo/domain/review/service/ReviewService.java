package com.daebangeo.domain.review.service;

import com.daebangeo.domain.listing.entity.Listing;
import com.daebangeo.domain.listing.repository.ListingRepository;
import com.daebangeo.domain.review.dto.ReviewDto.*;
import com.daebangeo.domain.review.entity.Review;
import com.daebangeo.domain.review.entity.ReviewUnlock;
import com.daebangeo.domain.review.repository.ReviewRepository;
import com.daebangeo.domain.review.repository.ReviewUnlockRepository;
import com.daebangeo.domain.user.entity.PointHistory;
import com.daebangeo.domain.user.entity.PointReason;
import com.daebangeo.domain.user.entity.User;
import com.daebangeo.domain.user.repository.PointHistoryRepository;
import com.daebangeo.domain.user.repository.UserRepository;
import com.daebangeo.global.exception.CustomException;
import com.daebangeo.global.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.daebangeo.domain.ai.service.AiService;
import com.daebangeo.domain.review.dto.ReviewDto.AiSummary;
import com.daebangeo.domain.review.dto.ReviewDto.CriterionSummary;
import java.util.Arrays;
import java.util.stream.Collectors;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.function.ToIntFunction;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ReviewService {

    private static final int REVIEW_POINT = 200;
    private static final int UNLOCK_COST = 50;

    private final ReviewRepository reviewRepository;
    private final ReviewUnlockRepository unlockRepository;
    private final ListingRepository listingRepository;
    private final UserRepository userRepository;
    private final PointHistoryRepository pointHistoryRepository;
    private final AiService aiService;

    // 9. 후기 작성 (+200P)
    @Transactional
    public CreateResponse create(Long userId, Long listingId, CreateRequest req) {
        User user = getUser(userId);
        Listing listing = getListing(listingId);
        if (reviewRepository.existsByListingIdAndUserId(listingId, userId))
            throw new CustomException(ErrorCode.DUPLICATE_REVIEW);

        Scores s = req.scores();
        Review review = reviewRepository.save(Review.builder()
                .listing(listing).user(user)
                .soundproof(s.soundproof()).bug(s.bug()).sunlight(s.sunlight())
                .water(s.water()).landlord(s.landlord())
                .comment(req.comment())
                .periodStart(req.periodStart()).periodEnd(req.periodEnd())
                .build());

        user.addPoint(REVIEW_POINT);
        pointHistoryRepository.save(new PointHistory(user, REVIEW_POINT, PointReason.REVIEW));
        refreshSummary(listing);
        return new CreateResponse(review.getId(), REVIEW_POINT, user.getPoint());
    }

    // 10. 후기 목록 + 평균 별점
    @Transactional
    public ListResponse getList(Long userId, Long listingId) {
        Listing listing = getListing(listingId);
        List<Review> reviews = reviewRepository.findByListingIdOrderByIdDesc(listingId);

        Map<String, Double> averages = new LinkedHashMap<>();
        averages.put("soundproof", avg(reviews, Review::getSoundproof));
        averages.put("bug", avg(reviews, Review::getBug));
        averages.put("sunlight", avg(reviews, Review::getSunlight));
        averages.put("water", avg(reviews, Review::getWater));
        averages.put("landlord", avg(reviews, Review::getLandlord));

        boolean locked = !reviews.isEmpty() && !canView(userId, listing);

        List<ReviewItem> items = locked ? List.of() : reviews.stream()
                .map(r -> new ReviewItem(r.getId(), r.getUser().getNickname(), Scores.from(r),
                        r.getComment(), r.getPeriodStart(), r.getPeriodEnd(),
                        userId != null && r.getUser().getId().equals(userId), r.getCreatedAt()))
                .toList();

        // teaser는 AI 후기 요약 연동 후 채움 (3주차)
        // 후기는 있는데 요약이 없으면 (시드 데이터) 지금 만들기
        if (!reviews.isEmpty() && listing.getReviewTeaser() == null) refreshSummary(listing);

        return new ListResponse(reviews.size(), averages, locked, locked ? UNLOCK_COST : 0,
                listing.getReviewTeaser(), items, locked ? null : toAiSummary(listing));
    }

    // 11. 포인트로 열람 (-50P, 매물 단위, 1회)
    @Transactional
    public UnlockResponse unlock(Long userId, Long listingId) {
        User user = getUser(userId);
        Listing listing = getListing(listingId);

        if (canView(userId, listing)) return new UnlockResponse(0, user.getPoint());
        if (!user.usePoint(UNLOCK_COST)) throw new CustomException(ErrorCode.NOT_ENOUGH_POINT);

        unlockRepository.save(new ReviewUnlock(user, listing));
        pointHistoryRepository.save(new PointHistory(user, -UNLOCK_COST, PointReason.UNLOCK));
        return new UnlockResponse(UNLOCK_COST, user.getPoint());
    }

    // 본인 매물, 본인이 후기 쓴 매물, 이미 열람한 매물은 무료로 볼 수 있음
    private boolean canView(Long userId, Listing listing) {
        if (userId == null) return false;
        return listing.isOwner(userId)
                || reviewRepository.existsByListingIdAndUserId(listing.getId(), userId)
                || unlockRepository.existsByUserIdAndListingId(userId, listing.getId());
    }

    private double avg(List<Review> reviews, ToIntFunction<Review> f) {
        if (reviews.isEmpty()) return 0.0;
        double v = reviews.stream().mapToInt(f).average().orElse(0);
        return Math.round(v * 10) / 10.0;
    }

    private User getUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new CustomException(ErrorCode.UNAUTHORIZED));
    }

    private Listing getListing(Long listingId) {
        return listingRepository.findById(listingId)
                .orElseThrow(() -> new CustomException(ErrorCode.NOT_FOUND));
    }

    private void refreshSummary(Listing listing) {
        List<Review> all = reviewRepository.findByListingIdOrderByIdDesc(listing.getId());
        var res = aiService.summarizeReviews(listing.getId(), all);
        if (res == null || res.byCriteria() == null) return;
        String lines = res.byCriteria().stream()
                .map(c -> c.criterion() + "|" + c.status() + "|" + clean(c.summary(), 200))
                .collect(Collectors.joining("\n"));
        listing.applyReviewSummary(lines, clean(res.etc(), 480), clean(res.teaser(), 190));
    }

    private AiSummary toAiSummary(Listing listing) {
        if (listing.getReviewSummary() == null) return null;
        List<CriterionSummary> items = Arrays.stream(listing.getReviewSummary().split("\n"))
                .map(line -> line.split("\\|", 3))
                .filter(p -> p.length == 3)
                .map(p -> new CriterionSummary(p[0], p[1], p[2]))
                .toList();
        return new AiSummary(items, listing.getReviewEtc());
    }

    private String clean(String s, int max) {
        if (s == null) return "";
        String v = s.replace("|", "/").replace("\n", " ").trim();
        return v.length() > max ? v.substring(0, max) : v;
    }
}