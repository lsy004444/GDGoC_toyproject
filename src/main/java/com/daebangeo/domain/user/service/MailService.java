package com.daebangeo.domain.user.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Slf4j
@Service
@RequiredArgsConstructor
public class MailService {

    // 메일 설정이 없으면 빈이 없을 수 있어서 ObjectProvider로 받음
    private final ObjectProvider<JavaMailSender> mailSenderProvider;

    @Value("${mail.enabled:false}")
    private boolean enabled;

    @Value("${spring.mail.username:}")
    private String from;

    public void sendCode(String email, String code) {
        // 발송 실패에 대비해 콘솔에도 항상 남김 (시연 백업용)
        log.info("[메일 인증] {} → 인증코드: {}", email, code);

        JavaMailSender sender = mailSenderProvider.getIfAvailable();
        if (!enabled || sender == null) return;

        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(from);
            message.setTo(email);
            message.setSubject("[대방어] 이메일 인증코드");
            message.setText("""
                    안녕하세요, 대방어입니다.

                    인증코드: %s

                    5분 안에 입력해주세요.
                    본인이 요청하지 않았다면 이 메일은 무시해주세요.
                    """.formatted(code));
            sender.send(message);
            log.info("[메일 인증] 발송 완료 → {}", email);
        } catch (Exception e) {
            log.error("[메일 인증] 발송 실패 → {} ({})", email, e.getMessage());
        }
    }
}