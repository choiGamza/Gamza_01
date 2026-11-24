package com.spring.domain.entity;

import com.spring.vo.HolidayVO;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "holiday")
@Getter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
public class Holiday {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long seq;

    @Column(name = "id", nullable = false, length = 50)
    private String userId;

    @Column(nullable = false, length = 50)
    private String name;

    @Column(nullable = false, length = 50)
    private String department;

    @Column(nullable = false, length = 50)
    private String holidaytype;

    @Column(nullable = false, length = 20)
    private String startday;

    @Column(nullable = false, length = 20)
    private String endday;

    @Column(columnDefinition = "TEXT")
    private String content;

    @Column(length = 50)
    private String position;

    @Column(nullable = false, length = 20)
    private String result;

    @PrePersist
    protected void onCreate() {
        if (this.result == null || this.result.isBlank()) {
            this.result = "대기";
        }
    }

    public void updateResult(String newResult) {
        this.result = newResult;
    }

    public HolidayVO toVO() {
        return HolidayVO.builder()
                .id(this.userId)
                .name(this.name)
                .department(this.department)
                .holidaytype(this.holidaytype)
                .startday(this.startday)
                .endday(this.endday)
                .content(this.content)
                .position(this.position)
                .result(this.result)
                .build();
    }
}
