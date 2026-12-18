package com.daebangeo.global.util;

import com.daebangeo.domain.user.entity.Campus;

import java.util.Map;

public final class GeoUtils {

    // TODO: 카카오맵에서 각 캠퍼스 정문 좌표를 확인해서 교체하기 (지금은 대략적인 값)
    private static final Map<Campus, double[]> GATES = Map.of(
            Campus.SUJEONG, new double[]{37.5926, 127.0164},
            Campus.UNJEONG, new double[]{37.6203, 127.0258}
    );

    private GeoUtils() {}

    // 도보 시간(분) = 직선거리(m) × 1.3 ÷ 80, 올림, 최소 1분
    public static int walkMinutes(Campus campus, double lat, double lng) {
        double[] gate = GATES.get(campus);
        double meters = distanceM(gate[0], gate[1], lat, lng);
        return Math.max(1, (int) Math.ceil(meters * 1.3 / 80));
    }

    public static double distanceFromGate(Campus campus, double lat, double lng) {
        double[] gate = GATES.get(campus);
        return distanceM(gate[0], gate[1], lat, lng);
    }

    // 하버사인 공식 (두 좌표 사이 거리, 미터)
    public static double distanceM(double lat1, double lng1, double lat2, double lng2) {
        double r = 6_371_000;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLng / 2) * Math.sin(dLng / 2);
        return 2 * r * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    // 개인정보 보호: 소수점 셋째 자리(약 100m)로 반올림
    public static double round3(double v) {
        return Math.round(v * 1000) / 1000.0;
    }
}