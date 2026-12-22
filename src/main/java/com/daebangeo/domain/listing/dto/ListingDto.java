package com.daebangeo.domain.listing.dto;

import com.daebangeo.domain.listing.entity.*;
import com.daebangeo.domain.user.entity.Campus;
import com.daebangeo.global.util.GeoUtils;
import jakarta.validation.constraints.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public class ListingDto {

    // 7. 등록
    public record CreateRequest(
            @NotBlank(message = "제목을 입력해주세요") @Size(max = 50) String title,
            @NotNull(message = "유형을 선택해주세요") ListingType type,
            @NotNull @Min(0) Integer deposit,
            @NotNull @Min(0) Integer rent,
            LocalDate moveInDate,
            boolean moveInImmediately,
            @NotBlank(message = "주소를 입력해주세요") String address,
            @NotNull Double lat,
            @NotNull Double lng,
            @NotNull(message = "기준 캠퍼스를 선택해주세요") Campus campus,
            @NotNull @Size(min = 3, max = 10, message = "사진은 3~10장이에요") List<String> images,
            @Size(max = 10, message = "태그는 10개까지예요") List<String> tags,
            String description,
            @NotBlank @Pattern(regexp = "^https://open\\.kakao\\.com/.+", message = "오픈채팅 링크 형식이 아니에요")
            String contactLink) {}

    // 8. 수정 (바꿀 필드만)
    public record UpdateRequest(
            @Size(max = 50) String title,
            ListingType type,
            @Min(0) Integer deposit,
            @Min(0) Integer rent,
            LocalDate moveInDate,
            Boolean moveInImmediately,
            String address,
            Double lat,
            Double lng,
            Campus campus,
            @Size(min = 3, max = 10, message = "사진은 3~10장이에요") List<String> images,
            @Size(max = 10) List<String> tags,
            String description,
            @Pattern(regexp = "^https://open\\.kakao\\.com/.+", message = "오픈채팅 링크 형식이 아니에요")
            String contactLink) {}

    public record SaveResponse(Long listingId, int walkMinutes) {}

    // 5. 목록
    public record ListItem(Long listingId, String title, ListingType type, int deposit, int rent,
                           String thumbnailUrl, double lat, double lng, Campus campus,
                           int walkMinutes, AiStatus aiStatus) {
        public static ListItem from(Listing l) {
            String thumb = l.getImages().isEmpty() ? null : l.getImages().get(0).getUrl();
            return new ListItem(l.getId(), l.getTitle(), l.getType(), l.getDeposit(), l.getRent(),
                    thumb, GeoUtils.round3(l.getLat()), GeoUtils.round3(l.getLng()),
                    l.getCampus(), l.getWalkMinutes(), l.getAiStatus());
        }
    }

    public record ListResponse(int totalCount, List<ListItem> listings) {}

    // 6. 상세
    public record Writer(Long userId, String nickname, boolean emailVerified) {}

    public record DetailResponse(Long listingId, String title, ListingType type, ListingStatus status,
                                 int deposit, int rent, LocalDate moveInDate, boolean moveInImmediately,
                                 List<String> images, List<String> tags, String description,
                                 double lat, double lng, Campus campus, int walkMinutes,
                                 String contactLink, AiStatus aiStatus, String aiReasons,
                                 long reviewCount, Writer writer, boolean isMine, boolean isLiked,
                                 LocalDateTime createdAt) {}

    // 12. 마이페이지용
    public record MyListing(Long listingId, String title, ListingType type, int deposit, int rent,
                            String thumbnailUrl, int walkMinutes, Campus campus,
                            ListingStatus status, AiStatus aiStatus) {
        public static MyListing from(Listing l) {
            String thumb = l.getImages().isEmpty() ? null : l.getImages().get(0).getUrl();
            return new MyListing(l.getId(), l.getTitle(), l.getType(), l.getDeposit(), l.getRent(),
                    thumb, l.getWalkMinutes(), l.getCampus(), l.getStatus(), l.getAiStatus());
        }
    }

    // 찜
    public record LikeResponse(boolean liked) {}
    // 21. 거래 상태 변경
    public record StatusRequest(ListingStatus status) {}
    public record StatusResponse(Long listingId, ListingStatus status) {}
}