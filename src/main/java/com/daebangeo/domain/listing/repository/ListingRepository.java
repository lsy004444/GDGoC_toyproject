package com.daebangeo.domain.listing.repository;

import com.daebangeo.domain.listing.entity.AiStatus;
import com.daebangeo.domain.listing.entity.Listing;
import com.daebangeo.domain.listing.entity.ListingStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import com.daebangeo.domain.user.entity.Campus;

import java.util.List;

public interface ListingRepository extends JpaRepository<Listing, Long> {

    @Query("select l from Listing l " +
            "where l.lat between :swLat and :neLat and l.lng between :swLng and :neLng " +
            "and l.status = :status and l.aiStatus <> :hidden")
    List<Listing> findInBounds(@Param("swLat") double swLat, @Param("swLng") double swLng,
                               @Param("neLat") double neLat, @Param("neLng") double neLng,
                               @Param("status") ListingStatus status,
                               @Param("hidden") AiStatus hidden);

    List<Listing> findByUserIdOrderByIdDesc(Long userId);

    List<Listing> findTop20ByCampusAndIdNotOrderByIdDesc(Campus campus, Long id);
}