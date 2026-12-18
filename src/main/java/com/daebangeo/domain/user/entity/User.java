package com.daebangeo.domain.user.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import java.time.LocalDateTime;

@Entity
@Table(name = "users")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class User {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String password;

    @Column(nullable = false, unique = true, length = 10)
    private String nickname;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Campus campus;

    @Column(nullable = false)
    private int point;

    private String criteria; // "soundproof,bug" (AI 후기 요약용, 3주차)

    @CreationTimestamp
    private LocalDateTime createdAt;

    @Builder
    public User(String email, String password, String nickname, Campus campus) {
        this.email = email;
        this.password = password;
        this.nickname = nickname;
        this.campus = campus;
        this.point = 0;
    }

    public void addPoint(int amount) { this.point += amount; }

    public boolean usePoint(int amount) {
        if (this.point < amount) return false;
        this.point -= amount;
        return true;
    }

    public void update(String nickname, Campus campus) {
        if (nickname != null) this.nickname = nickname;
        if (campus != null) this.campus = campus;
    }
}