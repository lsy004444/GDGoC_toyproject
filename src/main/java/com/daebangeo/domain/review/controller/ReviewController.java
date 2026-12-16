package com.daebangeo.domain.review.controller;

import com.daebangeo.domain.review.dto.ReviewDto.*;
import com.daebangeo.domain.review.service.ReviewService;
import com.daebangeo.global.common.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/listings/{listingId}/reviews")
@RequiredArgsConstructor
public class ReviewController {

    private final ReviewService reviewService;

    // 9. 작성
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<CreateResponse> create(@AuthenticationPrincipal Long userId,
                                              @PathVariable Long listingId,
                                              @Valid @RequestBody CreateRequest req) {
        return ApiResponse.ok(reviewService.create(userId, listingId, req));
    }

    // 10. 목록 (로그인 안 해도 됨)
    @GetMapping
    public ApiResponse<ListResponse> list(@AuthenticationPrincipal Long userId,
                                          @PathVariable Long listingId) {
        return ApiResponse.ok(reviewService.getList(userId, listingId));
    }

    // 11. 열람
    @PostMapping("/unlock")
    public ApiResponse<UnlockResponse> unlock(@AuthenticationPrincipal Long userId,
                                              @PathVariable Long listingId) {
        return ApiResponse.ok(reviewService.unlock(userId, listingId));
    }
}