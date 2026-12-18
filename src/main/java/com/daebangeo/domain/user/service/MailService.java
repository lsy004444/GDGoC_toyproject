package com.daebangeo.domain.user.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

@Slf4j
@Service
public class MailService {

    public void sendCode(String email, String code) {
        // TODO: JavaMailSender로 실제 발송 (나중에)
        log.info("[메일 인증] {} → 인증코드: {}", email, code);
    }
}