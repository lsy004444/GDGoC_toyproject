package com.daebangeo.domain.ai.dto;

import java.util.List;
import java.util.Map;

public class ReviewSummaryDto {

    // 백엔드 → AI 서버
    public record Request(Long listingId, List<Item> reviews) {}

    public record Item(Long reviewId, String comment, Map<String, Integer> scores) {}

    // AI 서버 → 백엔드
    public record Response(List<Criterion> byCriteria, String etc, String teaser) {}

    public record Criterion(String criterion, String status, String summary) {}
}