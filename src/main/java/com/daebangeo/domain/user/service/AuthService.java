package com.daebangeo.domain.user.service;

import com.daebangeo.domain.user.dto.AuthDto.*;
import com.daebangeo.domain.user.entity.EmailVerification;
import com.daebangeo.domain.user.entity.PointHistory;
import com.daebangeo.domain.user.entity.PointReason;
import com.daebangeo.domain.user.entity.User;
import com.daebangeo.domain.user.repository.EmailVerificationRepository;
import com.daebangeo.domain.user.repository.PointHistoryRepository;
import com.daebangeo.domain.user.repository.UserRepository;
import com.daebangeo.global.exception.CustomException;
import com.daebangeo.global.exception.ErrorCode;
import com.daebangeo.global.jwt.JwtProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AuthService {

    private static final String DOMAIN = "@sungshin.ac.kr";
    private static final int SIGNUP_BONUS = 100;

    private final UserRepository userRepository;
    private final EmailVerificationRepository verificationRepository;
    private final PointHistoryRepository pointHistoryRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtProvider jwtProvider;
    private final MailService mailService;
    private final SecureRandom random = new SecureRandom();

    // 1. 인증코드 발송
    @Transactional
    public EmailSendResponse sendCode(EmailSendRequest req) {
        String email = req.email().toLowerCase();
        if (!email.endsWith(DOMAIN)) throw new CustomException(ErrorCode.INVALID_EMAIL_DOMAIN);
        if (userRepository.existsByEmail(email)) throw new CustomException(ErrorCode.DUPLICATE_EMAIL);

        // 60초 안에 재발송 막기
        verificationRepository.findTopByEmailOrderByIdDesc(email).ifPresent(v -> {
            if (v.getSentAt().plusSeconds(60).isAfter(LocalDateTime.now()))
                throw new CustomException(ErrorCode.TOO_MANY_REQUESTS);
        });

        String code = String.format("%06d", random.nextInt(1_000_000));
        verificationRepository.save(new EmailVerification(email, code));
        mailService.sendCode(email, code);
        return new EmailSendResponse(300, 60);
    }

    // 2. 인증코드 확인
    @Transactional
    public EmailVerifyResponse verifyCode(EmailVerifyRequest req) {
        EmailVerification v = verificationRepository.findTopByEmailOrderByIdDesc(req.email().toLowerCase())
                .orElseThrow(() -> new CustomException(ErrorCode.INVALID_CODE));
        if (v.isExpired()) throw new CustomException(ErrorCode.CODE_EXPIRED);
        if (!v.getCode().equals(req.code())) throw new CustomException(ErrorCode.INVALID_CODE);
        v.verify();
        return new EmailVerifyResponse(true);
    }

    // 3. 회원가입
    @Transactional
    public SignupResponse signup(SignupRequest req) {
        String email = req.email().toLowerCase();

        // 인증 완료 후 30분 안에 가입해야 함
        EmailVerification v = verificationRepository.findTopByEmailOrderByIdDesc(email)
                .orElseThrow(() -> new CustomException(ErrorCode.EMAIL_NOT_VERIFIED));
        if (!v.isVerified() || v.getVerifiedAt().plusMinutes(30).isBefore(LocalDateTime.now()))
            throw new CustomException(ErrorCode.EMAIL_NOT_VERIFIED);

        if (userRepository.existsByEmail(email)) throw new CustomException(ErrorCode.DUPLICATE_EMAIL);
        if (userRepository.existsByNickname(req.nickname())) throw new CustomException(ErrorCode.DUPLICATE_NICKNAME);

        User user = userRepository.save(User.builder()
                .email(email)
                .password(passwordEncoder.encode(req.password()))
                .nickname(req.nickname())
                .campus(req.campus())
                .build());

        // 가입 보너스 +100P
        user.addPoint(SIGNUP_BONUS);
        pointHistoryRepository.save(new PointHistory(user, SIGNUP_BONUS, PointReason.SIGNUP));

        return new SignupResponse(user.getId(), user.getPoint());
    }

    // 4. 로그인
    public LoginResponse login(LoginRequest req) {
        User user = userRepository.findByEmail(req.email().toLowerCase())
                .orElseThrow(() -> new CustomException(ErrorCode.LOGIN_FAILED));
        if (!passwordEncoder.matches(req.password(), user.getPassword()))
            throw new CustomException(ErrorCode.LOGIN_FAILED);

        String token = jwtProvider.createToken(user.getId());
        return new LoginResponse(token, jwtProvider.getExpirationSec(),
                new UserSummary(user.getId(), user.getNickname(), user.getCampus(), user.getPoint()));
    }

    // 23. 닉네임 중복 확인
    public NicknameCheckResponse checkNickname(String nickname) {
        return new NicknameCheckResponse(!userRepository.existsByNickname(nickname));
    }
}