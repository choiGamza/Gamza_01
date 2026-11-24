package com.spring.domain.entity;

import com.spring.vo.DepartmentVO;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.*;

@Entity
@Table(name = "department")
@Getter
@Builder
@NoArgsConstructor(access = AccessLevel.PROTECTED)
@AllArgsConstructor
public class Department {

    @Id
    @Column(name = "department", nullable = false, length = 50)
    private String department;

    @Column(name = "totalnum", nullable = false)
    private int totalnum;

    public void incrementCount() {
        this.totalnum++;
    }

    public void decrementCount() {
        if (this.totalnum > 0) {
            this.totalnum--;
        }
    }

    public DepartmentVO toVO() {
        return new DepartmentVO(this.department, this.totalnum);
    }
}
