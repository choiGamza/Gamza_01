package com.spring.domain.repository;

import com.spring.domain.entity.Holiday;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface HolidayRepository extends JpaRepository<Holiday, Long> {

    List<Holiday> findByUserIdOrderByStartdayDescSeqDesc(String userId);

    List<Holiday> findAllByOrderByStartdayDescSeqDesc();

    List<Holiday> findByResultOrderByStartdayDescSeqDesc(String result);

    List<Holiday> findByUserIdAndHolidaytypeAndResult(String userId, String holidaytype, String result);

    List<Holiday> findByUserIdAndHolidaytypeAndStartdayAndResult(
            String userId, String holidaytype, String startday, String result);

    List<Holiday> findByUserIdAndHolidaytype(String userId, String holidaytype);

    List<Holiday> findByUserIdAndHolidaytypeAndStartday(String userId, String holidaytype, String startday);
}
