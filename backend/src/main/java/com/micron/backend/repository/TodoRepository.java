package com.micron.backend.repository;

import com.micron.backend.entity.TodoItem;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TodoRepository extends JpaRepository<TodoItem, Long> {
    List<TodoItem> findByEmployeeIdOrderByCreatedAtDesc(Long employeeId);
}
