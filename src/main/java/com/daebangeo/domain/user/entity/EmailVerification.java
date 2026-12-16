
package com.daebangeo.domain.user.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class EmailVerification {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String email;

    @Column(nullable = false, length = 6)
    private String code;

    @Column(nullable = false)
    private LocalDateTime expiresAt;

    private LocalDateTime sentAt;
    private boolean verified;
    private LocalDateTime verifiedAt;

    public EmailVerification(String email, String code) {
        this.email = email;
        this.code = code;
        this.sentAt = LocalDateTime.now();
        this.expiresAt = sentAt.plusMinutes(5);
        this.verified = false;
    }

    public boolean isExpired() { return LocalDateTime.now().isAfter(expiresAt); }

    public void verify() {
        this.verified = true;
        this.verifiedAt = LocalDateTime.now();
    }
}