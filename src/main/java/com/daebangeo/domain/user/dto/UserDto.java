package com.daebangeo.domain.user.dto;

import com.daebangeo.domain.listing.dto.ListingDto.MyListing;
import com.daebangeo.domain.review.dto.ReviewDto.MyReview;
import com.daebangeo.domain.user.entity.Campus;

import java.util.List;

public class UserDto {

    public record MeResponse(Long userId, String email, String nickname, Campus campus, int point,
                             List<String> criteria, List<MyListing> myListings,
                             List<MyReview> myReviews, List<MyListing> likedListings) {}
}