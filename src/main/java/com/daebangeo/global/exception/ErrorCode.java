package com.daebangeo.global.exception;

import lombok.AllArgsConstructor;
import lombok.Getter;
import org.springframework.http.HttpStatus;

@Getter
@AllArgsConstructor
public enum ErrorCode {
    INVALID_INPUT(HttpStatus.BAD_REQUEST, "입력값이 올바르지 않아요"),
    INVALID_EMAIL_DOMAIN(HttpStatus.BAD_REQUEST, "성신여대 메일(@sungshin.ac.kr)만 사용할 수 있어요"),
    INVALID_CODE(HttpStatus.BAD_REQUEST, "인증코드가 일치하지 않아요"),
    CODE_EXPIRED(HttpStatus.BAD_REQUEST, "인증코드가 만료됐어요"),
    EMAIL_NOT_VERIFIED(HttpStatus.BAD_REQUEST, "메일 인증을 먼저 완료해주세요"),
    NOT_ENOUGH_POINT(HttpStatus.BAD_REQUEST, "포인트가 부족해요"),
    UNAUTHORIZED(HttpStatus.UNAUTHORIZED, "로그인이 필요해요"),
    LOGIN_FAILED(HttpStatus.UNAUTHORIZED, "메일 또는 비밀번호가 일치하지 않아요"),
    FORBIDDEN(HttpStatus.FORBIDDEN, "권한이 없어요"),
    NOT_FOUND(HttpStatus.NOT_FOUND, "대상을 찾을 수 없어요"),
    DUPLICATE_EMAIL(HttpStatus.CONFLICT, "이미 가입된 메일이에요"),
    DUPLICATE_NICKNAME(HttpStatus.CONFLICT, "이미 사용 중인 닉네임이에요"),
    DUPLICATE_REVIEW(HttpStatus.CONFLICT, "이 매물에는 이미 후기를 작성했어요"),
    TOO_MANY_REQUESTS(HttpStatus.TOO_MANY_REQUESTS, "잠시 후 다시 시도해주세요"),
    AI_UNAVAILABLE(HttpStatus.SERVICE_UNAVAILABLE, "AI 작성에 실패했어요. 직접 입력해주세요"),
    INTERNAL_ERROR(HttpStatus.INTERNAL_SERVER_ERROR, "서버 오류가 발생했어요");

    private final HttpStatus status;
    private final String message;
}