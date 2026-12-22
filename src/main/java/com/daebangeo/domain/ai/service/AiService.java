package com.daebangeo.domain.ai.service;

import com.daebangeo.domain.ai.dto.AiDto.*;
import com.daebangeo.global.exception.CustomException;
import com.daebangeo.global.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import com.daebangeo.domain.ai.dto.ListingCheckDto;
import com.daebangeo.domain.listing.entity.Listing;
import com.daebangeo.domain.ai.dto.ReviewSummaryDto;
import com.daebangeo.domain.review.entity.Review;
import java.util.Map;

import java.util.ArrayList;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class AiService {

    private final RestClient aiRestClient;

    // 13번 AI 매물 글 초안
    public DraftResponse draft(DraftRequest req) {
        AiDraftResponse ai;
        try {
            ai = aiRestClient.post()
                    .uri("/ai/draft")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(req)
                    .retrieve()
                    .body(AiDraftResponse.class);
        } catch (Exception e) {
            log.warn("[AI 등록 도우미] 호출 실패: {}", e.getMessage());
            throw new CustomException(ErrorCode.AI_UNAVAILABLE);
        }
        if (ai == null) throw new CustomException(ErrorCode.AI_UNAVAILABLE);

        List<String> tags = ai.tags() == null ? List.of() : ai.tags();

        // 프론트가 하이라이트할 칸: AI가 실제로 채운 값
        List<String> filled = new ArrayList<>();
        if (hasText(ai.title())) filled.add("title");
        if (ai.type() != null) filled.add("type");
        if (ai.deposit() != null) filled.add("deposit");
        if (ai.rent() != null) filled.add("rent");
        if (hasText(ai.availableFrom())) filled.add("availableFrom");
        if (!tags.isEmpty()) filled.add("tags");
        if (hasText(ai.description())) filled.add("description");

        // 사용자가 직접 채워야 할 칸: AI가 못 채운 값 + 주소·사진은 항상
        List<String> missing = new ArrayList<>(ai.missingFields() == null ? List.of() : ai.missingFields());
        missing.add("address");
        missing.add("images");

        return new DraftResponse(ai.title(), ai.type(), ai.deposit(), ai.rent(), ai.availableFrom(),
                tags, ai.description(), filled, missing);
    }

    // 허위·광고 매물 필터링 (등록 직후)
    // 실패하면 null → 호출한 쪽에서 OK로 둠 (등록은 막지 않음)
    public ListingCheckDto.Response checkListing(Listing listing, List<Listing> similar) {
        var req = new ListingCheckDto.Request(
                listing.getId(), "CREATED",
                new ListingCheckDto.ListingInfo(listing.getTitle(), listing.getDescription(),
                        listing.getType().name(), listing.getDeposit(), listing.getRent(), listing.getTags()),
                similar.stream()
                        .map(l -> new ListingCheckDto.Similar(l.getId(), l.getTitle(), l.getDescription()))
                        .toList(),
                List.of());
        try {
            return aiRestClient.post()
                    .uri("/ai/listing-check")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(req)
                    .retrieve()
                    .body(ListingCheckDto.Response.class);
        } catch (Exception e) {
            log.warn("[AI 필터링] 호출 실패, OK로 처리: {}", e.getMessage());
            return null;
        }
    }

    // 후기 요약 (실패하면 null → 기존 요약 유지)
    public ReviewSummaryDto.Response summarizeReviews(Long listingId, List<Review> reviews) {
        var req = new ReviewSummaryDto.Request(listingId, reviews.stream()
                .map(r -> new ReviewSummaryDto.Item(r.getId(), r.getComment(), Map.of(
                        "soundproof", r.getSoundproof(), "bug", r.getBug(), "sunlight", r.getSunlight(),
                        "water", r.getWater(), "landlord", r.getLandlord())))
                .toList());
        try {
            return aiRestClient.post()
                    .uri("/ai/review-summary")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(req)
                    .retrieve()
                    .body(ReviewSummaryDto.Response.class);
        } catch (Exception e) {
            log.warn("[AI 후기 요약] 호출 실패: {}", e.getMessage());
            return null;
        }
    }

    private boolean hasText(String s) {
        return s != null && !s.isBlank();
    }
}