package com.spring.domain.entity;

import com.spring.vo.ProjectVO;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

@Entity
@Table(name = "projectmember")
@Getter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
public class ProjectMember {

    private static final DateTimeFormatter FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd");

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long seq;

    @Column(name = "`number`", nullable = false)
    private Integer projectNumber;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(name = "id", nullable = false, length = 50)
    private String userId;

    @Column(name = "`date`", nullable = false)
    private LocalDateTime createdAt;

    @Column(nullable = false)
    private int progress;

    @Column(nullable = false)
    private int sucess;

    @Column(nullable = false)
    private int totalprogress;

    @Column(nullable = false)
    private int important;

    @PrePersist
    protected void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
    }

    public void updateProgress(int progress, int sucess, int totalprogress) {
        this.progress = progress;
        this.sucess = sucess;
        this.totalprogress = totalprogress;
    }

    public ProjectVO toVO() {
        return ProjectVO.builder()
                .number(this.projectNumber != null ? this.projectNumber : 0)
                .title(this.title)
                .id(this.userId)
                .date(this.createdAt != null ? this.createdAt.format(FORMATTER) : "")
                .progress(this.progress)
                .sucess(this.sucess)
                .totalprogress(this.totalprogress)
                .important(this.important)
                .build();
    }
}
