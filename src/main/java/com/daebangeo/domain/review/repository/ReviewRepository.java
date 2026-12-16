package com.daebangeo.domain.review.repository;

import com.daebangeo.domain.review.entity.Review;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ReviewRepository extends JpaRepository<Review, Long> {
    List<Review> findByListingIdOrderByIdDesc(Long listingId);
    List<Review> findByUserIdOrderByIdDesc(Long userId);
    boolean existsByListingIdAndUserId(Long listingId, Long userId);
    long countByListingId(Long listingId);
    void deleteByListingId(Long listingId);
}