package com.daebangeo.domain.ai.dto;

import java.util.List;

public class ListingCheckDto {

    // 백엔드 → AI 서버
    public record Request(Long listingId, String trigger, ListingInfo listing,
                          List<Similar> similarListings, List<Report> reports) {}

    public record ListingInfo(String title, String description, String type,
                              Integer deposit, Integer rent, List<String> tags) {}

    public record Similar(Long listingId, String title, String description) {}

    public record Report(String reason, String detail) {}

    // AI 서버 → 백엔드
    public record Response(String verdict, List<Reason> reasons) {}

    public record Reason(String code, String message) {}
}