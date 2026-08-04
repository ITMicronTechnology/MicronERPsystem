package com.micron.backend.service;

import com.micron.backend.dto.DashboardResponse;
import com.micron.backend.entity.Employee;
import com.micron.backend.entity.JobStatus;
import com.micron.backend.entity.TodoItem;
import com.micron.backend.repository.SupportJobRepository;
import com.micron.backend.repository.TodoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class DashboardService {

    private final SupportJobRepository jobRepo;
    private final TodoRepository todoRepo;
    private final AuthService authService;

    /**
     * Performance is based on one month: completed vs pending tasks for the
     * current calendar month. Pie chart: completed = green, pending = red.
     */
    public DashboardResponse myDashboard() {
        Employee me = authService.currentEmployee();
        LocalDateTime monthStart = LocalDate.now().withDayOfMonth(1).atStartOfDay();

        long completed = jobRepo.countByAssignedToIdAndStatusAndCompletedAtAfter(
                me.getId(), JobStatus.COMPLETED, monthStart);
        long pending = jobRepo.countByAssignedToIdAndStatusNot(me.getId(), JobStatus.COMPLETED);

        long total = completed + pending;
        int performance = total == 0 ? 100 : (int) Math.round(completed * 100.0 / total);

        List<TodoItem> todos = todoRepo.findByEmployeeIdOrderByCreatedAtDesc(me.getId());

        return new DashboardResponse(completed, pending, performance,
                Map.of("completed", completed, "pending", pending), todos);
    }

    public TodoItem addTodo(String text) {
        return todoRepo.save(TodoItem.builder()
                .employee(authService.currentEmployee()).text(text).build());
    }

    public TodoItem toggleTodo(Long id) {
        TodoItem todo = todoRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Todo not found"));
        todo.setDone(!todo.isDone());
        return todoRepo.save(todo);
    }

    public void deleteTodo(Long id) { todoRepo.deleteById(id); }
}
