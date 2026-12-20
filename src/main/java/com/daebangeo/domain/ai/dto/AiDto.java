package com.daebangeo.domain.ai.dto;

import com.daebangeo.domain.listing.entity.ListingType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

public class AiDto {

    // 프론트 → 백엔드, 백엔드 → AI 서버 (같은 형식)
    public record DraftRequest(
            @NotBlank(message = "메모를 입력해주세요")
            @Size(min = 2, max = 1000, message = "메모는 2~1000자예요") String memo) {}

    // AI 서버 → 백엔드
    public record AiDraftResponse(String title, ListingType type, Integer deposit, Integer rent,
                                  String availableFrom, List<String> tags, String description,
                                  List<String> missingFields) {}

    // 백엔드 → 프론트 (13번 응답)
    public record DraftResponse(String title, ListingType type, Integer deposit, Integer rent,
                                String availableFrom, List<String> tags, String description,
                                List<String> filledFields, List<String> missingFields) {}
}