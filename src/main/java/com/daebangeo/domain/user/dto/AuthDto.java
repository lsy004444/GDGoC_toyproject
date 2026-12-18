package com.daebangeo.domain.user.dto;

import com.daebangeo.domain.user.entity.Campus;
import jakarta.validation.constraints.*;

public class AuthDto {

    // 1. 인증코드 발송
    public record EmailSendRequest(
            @NotBlank(message = "메일을 입력해주세요") @Email String email) {}

    public record EmailSendResponse(int expiresInSec, int resendAfterSec) {}

    // 2. 인증코드 확인
    public record EmailVerifyRequest(
            @NotBlank @Email String email,
            @NotBlank @Pattern(regexp = "\\d{6}", message = "인증코드는 6자리 숫자예요") String code) {}

    public record EmailVerifyResponse(boolean verified) {}

    // 3. 회원가입
    public record SignupRequest(
            @NotBlank @Email String email,
            @NotBlank @Pattern(regexp = "^(?=.*[A-Za-z])(?=.*\\d).{8,}$",
                    message = "비밀번호는 영문과 숫자를 포함해 8자 이상이에요") String password,
            @NotBlank @Size(min = 2, max = 10, message = "닉네임은 2~10자예요") String nickname,
            @NotNull(message = "주 캠퍼스를 선택해주세요") Campus campus,
            @AssertTrue(message = "서비스 이용약관에 동의해주세요") boolean agreeTerms,
            @AssertTrue(message = "개인정보 수집에 동의해주세요") boolean agreePrivacy) {}

    public record SignupResponse(Long userId, int point) {}

    // 4. 로그인
    public record LoginRequest(
            @NotBlank(message = "메일을 입력해주세요") String email,
            @NotBlank(message = "비밀번호를 입력해주세요") String password) {}

    public record LoginResponse(String accessToken, long expiresInSec, UserSummary user) {}

    public record UserSummary(Long userId, String nickname, Campus campus, int point) {}

    // 23. 닉네임 중복 확인
    public record NicknameCheckResponse(boolean available) {}
}