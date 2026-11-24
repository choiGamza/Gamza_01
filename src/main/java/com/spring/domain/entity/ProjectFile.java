package com.spring.domain.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "projectfile")
@Getter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
public class ProjectFile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long seq;

    @Column(name = "`number`", nullable = false)
    private Integer projectNumber;

    @Column(nullable = false, length = 255)
    private String projectname;

    @Column(name = "id", nullable = false, length = 50)
    private String userId;
}
