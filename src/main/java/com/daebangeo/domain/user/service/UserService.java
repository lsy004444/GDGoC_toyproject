package com.daebangeo.domain.user.service;

import com.daebangeo.domain.listing.dto.ListingDto.MyListing;
import com.daebangeo.domain.listing.repository.ListingLikeRepository;
import com.daebangeo.domain.listing.repository.ListingRepository;
import com.daebangeo.domain.review.dto.ReviewDto.MyReview;
import com.daebangeo.domain.review.repository.ReviewRepository;
import com.daebangeo.domain.user.dto.UserDto.MeResponse;
import com.daebangeo.domain.user.entity.User;
import com.daebangeo.domain.user.repository.UserRepository;
import com.daebangeo.global.exception.CustomException;
import com.daebangeo.global.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Arrays;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository userRepository;
    private final ListingRepository listingRepository;
    private final ReviewRepository reviewRepository;
    private final ListingLikeRepository listingLikeRepository;

    // 12. 내 정보
    public MeResponse getMe(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new CustomException(ErrorCode.UNAUTHORIZED));

        List<String> criteria = (user.getCriteria() == null || user.getCriteria().isBlank())
                ? List.of() : Arrays.asList(user.getCriteria().split(","));

        List<MyListing> myListings = listingRepository.findByUserIdOrderByIdDesc(userId)
                .stream().map(MyListing::from).toList();

        List<MyReview> myReviews = reviewRepository.findByUserIdOrderByIdDesc(userId).stream()
                .map(r -> new MyReview(r.getId(), r.getListing().getId(), r.getListing().getTitle(),
                        r.getComment(), r.getCreatedAt()))
                .toList();

        List<MyListing> liked = listingLikeRepository.findByUserIdOrderByIdDesc(userId).stream()
                .map(like -> MyListing.from(like.getListing()))
                .toList();

        return new MeResponse(user.getId(), user.getEmail(), user.getNickname(), user.getCampus(),
                user.getPoint(), criteria, myListings, myReviews, liked);
    }
}