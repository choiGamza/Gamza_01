package com.spring.domain.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "projecttask")
@Getter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
public class ProjectTask {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long seq;

    @Column(name = "`number`", nullable = false)
    private Integer projectNumber;

    @Column(nullable = false, length = 200)
    private String task;
}
