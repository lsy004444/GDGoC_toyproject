package com.daebangeo.domain.listing.entity;

import com.daebangeo.domain.user.entity.Campus;
import com.daebangeo.domain.user.entity.User;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Listing {

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false, length = 50)
    private String title;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ListingType type;

    private int deposit;
    private int rent;

    private LocalDate moveInDate;
    private boolean moveInImmediately;

    @Column(nullable = false)
    private String address;

    private double lat;
    private double lng;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Campus campus;

    private int walkMinutes;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(nullable = false)
    private String contactLink;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ListingStatus status;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private AiStatus aiStatus;

    @Column(columnDefinition = "JSON")
    private String aiReasons;

    @Column(columnDefinition = "TEXT")
    private String reviewSummary; // "criterion|status|summary" 한 줄씩

    @Column(length = 500)
    private String reviewEtc;

    @Column(length = 200)
    private String reviewTeaser;

    private int reportCount;

    @OneToMany(mappedBy = "listing", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("sortOrder ASC")
    private List<ListingImage> images = new ArrayList<>();

    @ElementCollection
    @CollectionTable(name = "listing_tags", joinColumns = @JoinColumn(name = "listing_id"))
    @Column(name = "name")
    private List<String> tags = new ArrayList<>();

    @CreationTimestamp
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime updatedAt;

    @Builder
    public Listing(User user, String title, ListingType type, int deposit, int rent,
                   LocalDate moveInDate, boolean moveInImmediately, String address,
                   double lat, double lng, Campus campus, int walkMinutes,
                   String description, String contactLink, List<String> tags) {
        this.user = user;
        this.title = title;
        this.type = type;
        this.deposit = deposit;
        this.rent = rent;
        this.moveInDate = moveInDate;
        this.moveInImmediately = moveInImmediately;
        this.address = address;
        this.lat = lat;
        this.lng = lng;
        this.campus = campus;
        this.walkMinutes = walkMinutes;
        this.description = description;
        this.contactLink = contactLink;
        this.tags = tags != null ? new ArrayList<>(tags) : new ArrayList<>();
        this.status = ListingStatus.ACTIVE;
        this.aiStatus = AiStatus.OK;
    }

    public void replaceImages(List<String> urls) {
        this.images.clear();
        for (int i = 0; i < urls.size(); i++) {
            this.images.add(new ListingImage(this, urls.get(i), i));
        }
    }

    public void applyReviewSummary(String summary, String etc, String teaser) {
        this.reviewSummary = summary;
        this.reviewEtc = etc;
        this.reviewTeaser = teaser;
    }

    public void changeStatus(ListingStatus status) { this.status = status; }

    public void applyAiResult(AiStatus aiStatus, String aiReasons) {
        this.aiStatus = aiStatus;
        this.aiReasons = aiReasons;
    }

    public boolean isOwner(Long userId) { return this.user.getId().equals(userId); }

    public void update(String title, ListingType type, Integer deposit, Integer rent,
                       LocalDate moveInDate, Boolean moveInImmediately, String description,
                       String contactLink, List<String> tags) {
        if (title != null) this.title = title;
        if (type != null) this.type = type;
        if (deposit != null) this.deposit = deposit;
        if (rent != null) this.rent = rent;
        if (moveInDate != null) this.moveInDate = moveInDate;
        if (moveInImmediately != null) this.moveInImmediately = moveInImmediately;
        if (description != null) this.description = description;
        if (contactLink != null) this.contactLink = contactLink;
        if (tags != null) {
            this.tags.clear();
            this.tags.addAll(tags);
        }
    }

    public void updateLocation(String address, double lat, double lng, Campus campus, int walkMinutes) {
        this.address = address;
        this.lat = lat;
        this.lng = lng;
        this.campus = campus;
        this.walkMinutes = walkMinutes;
    }
}