package com.spring.domain.entity;

import com.spring.vo.TaskVO;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

@Entity
@Table(name = "task")
@Getter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
public class PersonalTask {

    private static final DateTimeFormatter FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer bid;

    @Column(name = "id", nullable = false, length = 50)
    private String userId;

    @Column(nullable = false, length = 500)
    private String task;

    @Column(nullable = false)
    private LocalDateTime rdate;

    @PrePersist
    protected void onCreate() {
        if (this.rdate == null) {
            this.rdate = LocalDateTime.now();
        }
    }

    public void updateTask(String task) {
        this.task = task;
    }

    public TaskVO toVO() {
        return TaskVO.builder()
                .bid(this.bid != null ? this.bid : 0)
                .id(this.userId)
                .task(this.task)
                .rdate(this.rdate != null ? this.rdate.format(FORMATTER) : "")
                .build();
    }
}
