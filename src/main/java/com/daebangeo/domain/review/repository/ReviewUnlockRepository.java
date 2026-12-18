package com.daebangeo.domain.review.repository;

import com.daebangeo.domain.review.entity.ReviewUnlock;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReviewUnlockRepository extends JpaRepository<ReviewUnlock, Long> {
    boolean existsByUserIdAndListingId(Long userId, Long listingId);
    void deleteByListingId(Long listingId);
}