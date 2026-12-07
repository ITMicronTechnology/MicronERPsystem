package com.micron.backend.service;

import com.micron.backend.dto.DashboardResponse;
import com.micron.backend.entity.Employee;
import com.micron.backend.entity.JobStatus;
import com.micron.backend.entity.TodoItem;
import com.micron.backend.repository.SupportJobRepository;
import com.micron.backend.repository.TodoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

<<<<<<< HEAD
=======
import java.time.LocalDate;
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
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
<<<<<<< HEAD
     * Performance for one period: WEEK, MONTH, YEAR or ALL (every job ever
     * assigned to the employee). Completed and pending are always counted over
     * the SAME window -- completions by when they were closed, open jobs by
     * when they were raised -- so the percentage is not comparing two
     * different stretches of time. Pie chart: completed = green, pending = red.
     *
     * The window starts at the beginning of the current calendar week / month
     * / year, not "the last 7 or 30 days", so the figures line up with how the
     * desk reports its month.
     */
    public DashboardResponse myDashboard(String period) {
        Employee me = authService.currentEmployee();
        LocalDateTime from = ReportPeriod.startOf(period);

        long completed, pending;
        if (from == null) {
            completed = jobRepo.countByAssignedToIdAndStatus(me.getId(), JobStatus.COMPLETED);
            pending = jobRepo.countByAssignedToIdAndStatusNot(me.getId(), JobStatus.COMPLETED);
        } else {
            completed = jobRepo.countByAssignedToIdAndStatusAndCompletedAtAfter(
                    me.getId(), JobStatus.COMPLETED, from);
            pending = jobRepo.countByAssignedToIdAndStatusNotAndCreatedAtAfter(
                    me.getId(), JobStatus.COMPLETED, from);
        }
=======
     * Performance is based on one month: completed vs pending tasks for the
     * current calendar month. Pie chart: completed = green, pending = red.
     */
    public DashboardResponse myDashboard() {
        Employee me = authService.currentEmployee();
        LocalDateTime monthStart = LocalDate.now().withDayOfMonth(1).atStartOfDay();

        long completed = jobRepo.countByAssignedToIdAndStatusAndCompletedAtAfter(
                me.getId(), JobStatus.COMPLETED, monthStart);
        long pending = jobRepo.countByAssignedToIdAndStatusNot(me.getId(), JobStatus.COMPLETED);
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

        long total = completed + pending;
        int performance = total == 0 ? 100 : (int) Math.round(completed * 100.0 / total);

        List<TodoItem> todos = todoRepo.findByEmployeeIdOrderByCreatedAtDesc(me.getId());

        return new DashboardResponse(completed, pending, performance,
<<<<<<< HEAD
                Map.of("completed", completed, "pending", pending), todos,
                ReportPeriod.normalise(period));
=======
                Map.of("completed", completed, "pending", pending), todos);
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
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
