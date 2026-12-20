package com.daebangeo.domain.ai.controller;

import com.daebangeo.domain.ai.dto.AiDto.*;
import com.daebangeo.domain.ai.service.AiService;
import com.daebangeo.global.common.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class AiController {

    private final AiService aiService;

    // 13. AI 매물 글 초안 (로그인 필요)
    @PostMapping("/ai/listing-draft")
    public ApiResponse<DraftResponse> draft(@Valid @RequestBody DraftRequest req) {
        return ApiResponse.ok(aiService.draft(req));
    }
}