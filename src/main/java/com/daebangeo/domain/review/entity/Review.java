package com.daebangeo.domain.review.entity;

import com.daebangeo.domain.listing.entity.Listing;
import com.daebangeo.domain.user.entity.User;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import java.time.LocalDateTime;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@Table(uniqueConstraints = @UniqueConstraint(columnNames = {"listing_id", "user_id"}))
public class Review {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "listing_id", nullable = false)
    private Listing listing;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    private int soundproof;
    private int bug;
    private int sunlight;
    private int water;
    private int landlord;

    @Column(length = 50)
    private String comment;

    private String periodStart; // "2025-03"
    private String periodEnd;   // null이면 거주 중

    @CreationTimestamp
    private LocalDateTime createdAt;

    @Builder
    public Review(Listing listing, User user, int soundproof, int bug, int sunlight,
                  int water, int landlord, String comment, String periodStart, String periodEnd) {
        this.listing = listing;
        this.user = user;
        this.soundproof = soundproof;
        this.bug = bug;
        this.sunlight = sunlight;
        this.water = water;
        this.landlord = landlord;
        this.comment = comment;
        this.periodStart = periodStart;
        this.periodEnd = periodEnd;
    }
}