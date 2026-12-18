package com.daebangeo.domain.user.controller;

import com.daebangeo.domain.user.dto.AuthDto.*;
import com.daebangeo.domain.user.service.AuthService;
import com.daebangeo.global.common.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    // 1. 인증코드 발송
    @PostMapping("/auth/email/send")
    public ApiResponse<EmailSendResponse> sendCode(@Valid @RequestBody EmailSendRequest req) {
        return ApiResponse.ok(authService.sendCode(req));
    }

    // 2. 인증코드 확인
    @PostMapping("/auth/email/verify")
    public ApiResponse<EmailVerifyResponse> verify(@Valid @RequestBody EmailVerifyRequest req) {
        return ApiResponse.ok(authService.verifyCode(req));
    }

    // 3. 회원가입
    @PostMapping("/auth/signup")
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<SignupResponse> signup(@Valid @RequestBody SignupRequest req) {
        return ApiResponse.ok(authService.signup(req));
    }

    // 4. 로그인
    @PostMapping("/auth/login")
    public ApiResponse<LoginResponse> login(@Valid @RequestBody LoginRequest req) {
        return ApiResponse.ok(authService.login(req));
    }

    // 23. 닉네임 중복 확인
    @GetMapping("/users/nickname-check")
    public ApiResponse<NicknameCheckResponse> checkNickname(@RequestParam String nickname) {
        return ApiResponse.ok(authService.checkNickname(nickname));
    }
}