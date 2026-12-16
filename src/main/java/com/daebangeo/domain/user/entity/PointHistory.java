package com.daebangeo.domain.user.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import java.time.LocalDateTime;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PointHistory {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false)
    private int amount; // +100, +200, -50

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PointReason reason;

    @CreationTimestamp
    private LocalDateTime createdAt;

    public PointHistory(User user, int amount, PointReason reason) {
        this.user = user;
        this.amount = amount;
        this.reason = reason;
    }
}