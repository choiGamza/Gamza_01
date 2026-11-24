package com.spring.domain.entity;

import com.spring.vo.ProjectTaskDetailVO;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "projecttaskdetail")
@Getter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
public class ProjectTaskDetail {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long seq;

    @Column(name = "`number`", nullable = false)
    private Integer projectNumber;

    @Column(nullable = false, length = 200)
    private String task;

    @Column(nullable = false, length = 500)
    private String taskdetail;

    @Column(nullable = false, length = 20)
    private String progress;

    @PrePersist
    protected void onCreate() {
        if (this.progress == null || this.progress.isBlank()) {
            this.progress = "process";
        }
    }

    public void updateProgress(String progress) {
        this.progress = progress;
    }

    public ProjectTaskDetailVO toVO() {
        return ProjectTaskDetailVO.builder()
                .number(this.projectNumber != null ? this.projectNumber : 0)
                .task(this.task)
                .taskdetail(this.taskdetail)
                .progress(this.progress)
                .build();
    }
}
