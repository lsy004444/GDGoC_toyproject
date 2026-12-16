package com.daebangeo.domain.user.repository;

import com.daebangeo.domain.user.entity.PointHistory;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PointHistoryRepository extends JpaRepository<PointHistory, Long> {
}