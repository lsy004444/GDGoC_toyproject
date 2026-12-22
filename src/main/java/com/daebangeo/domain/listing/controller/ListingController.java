package com.daebangeo.domain.listing.controller;

import com.daebangeo.domain.listing.dto.ListingDto.*;
import com.daebangeo.domain.listing.entity.ListingSort;
import com.daebangeo.domain.listing.entity.ListingType;
import com.daebangeo.domain.listing.service.ListingService;
import com.daebangeo.domain.user.entity.Campus;
import com.daebangeo.global.common.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import com.daebangeo.domain.listing.dto.ListingDto.LikeResponse;

import java.util.List;

@RestController
@RequestMapping("/listings")
@RequiredArgsConstructor
public class ListingController {

    private final ListingService listingService;

    // 5. 목록
    @GetMapping
    public ApiResponse<ListResponse> list(
            @RequestParam Campus campus,
            @RequestParam double swLat, @RequestParam double swLng,
            @RequestParam double neLat, @RequestParam double neLng,
            @RequestParam(required = false) List<ListingType> types,
            @RequestParam(required = false) Integer rentMin,
            @RequestParam(required = false) Integer rentMax,
            @RequestParam(required = false) Integer depositMin,
            @RequestParam(required = false) Integer depositMax,
            @RequestParam(defaultValue = "DISTANCE") ListingSort sort) {
        return ApiResponse.ok(listingService.getList(campus, swLat, swLng, neLat, neLng,
                types, rentMin, rentMax, depositMin, depositMax, sort));
    }

    // 6. 상세 (로그인 안 해도 됨, 하면 isMine 반영)
    @GetMapping("/{listingId}")
    public ApiResponse<DetailResponse> detail(@AuthenticationPrincipal Long userId,
                                              @PathVariable Long listingId) {
        return ApiResponse.ok(listingService.getDetail(userId, listingId));
    }

    // 7. 등록
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<SaveResponse> create(@AuthenticationPrincipal Long userId,
                                            @Valid @RequestBody CreateRequest req) {
        return ApiResponse.ok(listingService.create(userId, req));
    }

    // 8. 수정
    @PatchMapping("/{listingId}")
    public ApiResponse<SaveResponse> update(@AuthenticationPrincipal Long userId,
                                            @PathVariable Long listingId,
                                            @Valid @RequestBody UpdateRequest req) {
        return ApiResponse.ok(listingService.update(userId, listingId, req));
    }

    // 20. 삭제
    @DeleteMapping("/{listingId}")
    public ApiResponse<Void> delete(@AuthenticationPrincipal Long userId,
                                    @PathVariable Long listingId) {
        listingService.delete(userId, listingId);
        return ApiResponse.ok(null);
    }

    // 21. 거래 상태 변경 (로그인 필요)
    @PatchMapping("/{listingId}/status")
    public ApiResponse<StatusResponse> changeStatus(@AuthenticationPrincipal Long userId,
                                                    @PathVariable Long listingId,
                                                    @RequestBody StatusRequest req) {
        return ApiResponse.ok(listingService.changeStatus(userId, listingId, req.status()));
    }

    // 찜하기 (로그인 필요)
    @PostMapping("/{listingId}/like")
    public ApiResponse<LikeResponse> like(@AuthenticationPrincipal Long userId,
                                          @PathVariable Long listingId) {
        return ApiResponse.ok(listingService.like(userId, listingId));
    }

    // 찜 취소 (로그인 필요)
    @DeleteMapping("/{listingId}/like")
    public ApiResponse<LikeResponse> unlike(@AuthenticationPrincipal Long userId,
                                            @PathVariable Long listingId) {
        return ApiResponse.ok(listingService.unlike(userId, listingId));
    }
}