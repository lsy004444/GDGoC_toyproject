package com.daebangeo.domain.listing.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ListingImage {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "listing_id", nullable = false)
    private Listing listing;

    @Column(nullable = false)
    private String url;

    private int sortOrder; // 0 = 대표 사진

    public ListingImage(Listing listing, String url, int sortOrder) {
        this.listing = listing;
        this.url = url;
        this.sortOrder = sortOrder;
    }
}