package com.daebangeo.domain.listing.repository;

import com.daebangeo.domain.listing.entity.ListingLike;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ListingLikeRepository extends JpaRepository<ListingLike, Long> {
    boolean existsByUserIdAndListingId(Long userId, Long listingId);
    Optional<ListingLike> findByUserIdAndListingId(Long userId, Long listingId);
    List<ListingLike> findByUserIdOrderByIdDesc(Long userId);
    void deleteByListingId(Long listingId);
}