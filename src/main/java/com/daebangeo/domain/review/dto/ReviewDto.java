package com.daebangeo.domain.review.dto;

import com.daebangeo.domain.review.entity.Review;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public class ReviewDto {

    public record Scores(
            @NotNull @Min(1) @Max(5) Integer soundproof,
            @NotNull @Min(1) @Max(5) Integer bug,
            @NotNull @Min(1) @Max(5) Integer sunlight,
            @NotNull @Min(1) @Max(5) Integer water,
            @NotNull @Min(1) @Max(5) Integer landlord) {

        public static Scores from(Review r) {
            return new Scores(r.getSoundproof(), r.getBug(), r.getSunlight(), r.getWater(), r.getLandlord());
        }
    }

    // 9. 작성
    public record CreateRequest(
            @NotNull(message = "별점을 모두 입력해주세요") @Valid Scores scores,
            @Size(max = 50, message = "한 줄 평은 50자까지예요") String comment,
            @Pattern(regexp = "\\d{4}-\\d{2}", message = "거주 기간은 YYYY-MM 형식이에요") String periodStart,
            @Pattern(regexp = "\\d{4}-\\d{2}", message = "거주 기간은 YYYY-MM 형식이에요") String periodEnd) {}

    public record CreateResponse(Long reviewId, int earnedPoint, int point) {}

    // 10. 목록
    public record ReviewItem(Long reviewId, String nickname, Scores scores, String comment,
                             String periodStart, String periodEnd, boolean isMine,
                             LocalDateTime createdAt) {}

    public record ListResponse(long reviewCount, Map<String, Double> averages, boolean locked,
                               int unlockCost, String teaser, List<ReviewItem> reviews, AiSummary aiSummary) {}

    // 11. 열람
    public record UnlockResponse(int usedPoint, int point) {}

    // 12. 마이페이지용
    public record MyReview(Long reviewId, Long listingId, String listingTitle, String comment,
                           LocalDateTime createdAt) {}

    public record CriterionSummary(String criterion, String status, String summary) {}

    public record AiSummary(List<CriterionSummary> byCriteria, String etc) {}
}