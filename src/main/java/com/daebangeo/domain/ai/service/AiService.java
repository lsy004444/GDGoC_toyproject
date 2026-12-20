package com.daebangeo.domain.ai.service;

import com.daebangeo.domain.ai.dto.AiDto.*;
import com.daebangeo.global.exception.CustomException;
import com.daebangeo.global.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.ArrayList;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class AiService {

    private final RestClient aiRestClient;

    // 13. AI 매물 글 초안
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

    private boolean hasText(String s) {
        return s != null && !s.isBlank();
    }
}