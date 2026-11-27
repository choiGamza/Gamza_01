package com.spring.domain.repository;

import com.spring.domain.entity.Attendance;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface AttendanceRepository extends JpaRepository<Attendance, Long> {

    Optional<Attendance> findByUserIdAndWorkDate(String userId, LocalDate workDate);

    List<Attendance> findByUserIdAndWorkDateBetweenOrderByWorkDateAsc(
            String userId, LocalDate startDate, LocalDate endDate);

    List<Attendance> findByWorkDate(LocalDate workDate);

    void deleteByUserIdAndWorkDate(String userId, LocalDate workDate);
}
