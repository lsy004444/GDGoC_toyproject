package com.daebangeo.domain.user.controller;

import com.daebangeo.domain.user.dto.UserDto.MeResponse;
import com.daebangeo.domain.user.service.UserService;
import com.daebangeo.global.common.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    // 12. 내 정보
    @GetMapping("/users/me")
    public ApiResponse<MeResponse> me(@AuthenticationPrincipal Long userId) {
        return ApiResponse.ok(userService.getMe(userId));
    }
}