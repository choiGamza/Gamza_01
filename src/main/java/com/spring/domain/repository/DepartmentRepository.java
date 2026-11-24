package com.spring.domain.repository;

import com.spring.domain.entity.Department;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DepartmentRepository extends JpaRepository<Department, String> {

    List<Department> findAllByOrderByDepartmentAsc();
}
