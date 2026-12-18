package com.daebangeo.domain.image;

import com.daebangeo.global.common.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequiredArgsConstructor
public class ImageController {

    private final ImageService imageService;

    public record ImageResponse(String url) {}

    // 19. 이미지 업로드
    @PostMapping(value = "/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public ApiResponse<ImageResponse> upload(@RequestPart("file") MultipartFile file) {
        return ApiResponse.ok(new ImageResponse(imageService.upload(file)));
    }
}