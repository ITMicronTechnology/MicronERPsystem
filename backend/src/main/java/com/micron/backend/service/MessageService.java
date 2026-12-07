package com.micron.backend.service;

import com.micron.backend.dto.MessageDto;
import com.micron.backend.dto.SendMessageRequest;
import com.micron.backend.entity.Employee;
import com.micron.backend.entity.Message;
import com.micron.backend.repository.EmployeeRepository;
import com.micron.backend.repository.MessageRepository;
import com.micron.backend.repository.UserPresenceRepository;
import com.micron.backend.entity.UserPresence;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/**
 * Messages and notifications for every portal.
 *
 * Job services call {@link #jobAssigned} / {@link #jobUpdate} whenever a job is
 * given to someone or comes back; people write to each other with
 * {@link #send}. A failure to write a message never breaks the job itself.
 */
@Service
@RequiredArgsConstructor
public class MessageService {

    private static final Logger log = LoggerFactory.getLogger(MessageService.class);

    /** Where a recipient works each module's jobs. */
    private static final Map<String, String> MY_JOBS = Map.of(
            "IT", "/my-jobs",
            "LOGISTICS", "/logistics/my-jobs",
            "PROCUREMENT", "/procurement/my-jobs",
            "ACCOUNTS", "/accounts/my-jobs");

    private final MessageRepository repo;
    private final EmployeeRepository employeeRepo;
    private final AuthService authService;
    private final UserPresenceRepository presenceRepo;
    private final com.micron.backend.repository.UserRepository userRepo;

    /** Seen within this many seconds (and not logged out) = online. Portals ping every 60 s. */
    private static final long ONLINE_SECONDS = 150;

    /* ==================== written by the system ==================== */

    /**
     * Tell {@code to} a job is now theirs. {@code details} is the full brief
     * (one "Label: value" per line) so the message reads on its own.
     */
    public void jobAssigned(Employee to, String module, String jobNo, String title, String details) {
        write(to, "JOB", module, "New job " + jobNo + " — " + title,
                details, jobNo, MY_JOBS.getOrDefault(module, null));
    }

    /** A job someone sent was completed / rejected / updated — tell the sender. */
    public void jobUpdate(Employee to, String module, String jobNo, String subject, String details, String link) {
        write(to, "UPDATE", module, subject, details, jobNo, link);
    }

    /** Anything else worth a notification (leave decided, stock request issued…). */
    public void notifyEmployee(Employee to, String module, String refNo, String subject, String details, String link) {
        write(to, "UPDATE", module, subject, details, refNo, link);
    }

    /** Accounts-officer login roles (same names as SecurityConfig). */
    private static final java.util.Set<String> ACCOUNTS_ROLES = java.util.Set.of("ACCOUNTS_OFFICER", "ACCOUNTS", "ACCOUNT", "ACCOUNTANT", "FINANCE");

    /** Notify every accounts officer — orders, invoices, commissions and deliveries they must act on. */
    public void notifyAccounts(String refNo, String subject, String details) {
        notifyRoles(ACCOUNTS_ROLES, "ACCOUNTS", refNo, subject, details, null);
    }

    /** Notify everyone whose login role is in {@code roles}. */
    public void notifyRoles(java.util.Set<String> roles, String module, String refNo, String subject, String details, String link) {
        java.util.Set<Long> done = new java.util.HashSet<>();
        for (com.micron.backend.entity.User u : userRepo.findAll()) {
            String role = u.getRole() == null || u.getRole().getRoleName() == null ? ""
                    : u.getRole().getRoleName().trim().toUpperCase().replace(' ', '_').replace('-', '_');
            if (roles.contains(role) && u.getEmployee() != null && done.add(u.getEmployee().getId()))
                write(u.getEmployee(), "UPDATE", module, subject, details, refNo, link);
        }
    }

    /** Notify everyone holding an Admin or System Admin login (e.g. a new leave request). */
    public void notifyAdmins(String module, String refNo, String subject, String details, String link) {
        java.util.Set<Long> done = new java.util.HashSet<>();
        for (com.micron.backend.entity.User u : userRepo.findAll()) {
            String role = u.getRole() == null || u.getRole().getRoleName() == null ? "" : u.getRole().getRoleName().trim().toUpperCase().replace(' ', '_');
            boolean admin = role.equals("ADMIN") || role.equals("ADMINISTRATOR") || role.equals("SYSTEM_ADMIN") || role.equals("SYSADMIN");
            if (admin && u.getEmployee() != null && done.add(u.getEmployee().getId()))
                write(u.getEmployee(), "UPDATE", module, subject, details, refNo, link);
        }
    }

    /** Only when the assignee actually changed — avoids repeat messages on every save. */
    public void jobAssignedIfChanged(Long previousId, Employee now, String module, String jobNo, String title, String details) {
        if (now == null || Objects.equals(previousId, now.getId())) return;
        jobAssigned(now, module, jobNo, title, details);
    }

    protected void write(Employee to, String kind, String module, String subject, String body, String refNo, String link) {
        if (to == null) return;
        try {
            Employee from = currentOrNull();
            if (from != null && from.getId().equals(to.getId()) && "JOB".equals(kind)) return; // took it yourself
            repo.save(Message.builder()
                    .recipient(to)
                    .sender(from)
                    .senderName(from != null ? from.getFullName() : "Micron ERP")
                    .kind(kind).module(module)
                    .subject(trim(subject, 250)).body(trim(body, 3990))
                    .refNo(refNo).link(link)
                    .build());
        } catch (RuntimeException e) {
            log.warn("Could not write message '{}' to employee {}: {}", subject, to.getId(), e.getMessage());
        }
    }

    /* ==================== the signed-in user's inbox ==================== */

    public List<MessageDto> inbox() {
        return repo.findTop200ByRecipientIdOrderByCreatedAtDesc(me().getId()).stream().map(MessageDto::of).toList();
    }

    public List<MessageDto> sent() {
        return repo.findTop200BySenderIdOrderByCreatedAtDesc(me().getId()).stream().map(MessageDto::of).toList();
    }

    @Transactional
    public long unreadCount() {
        Employee me = currentOrNull();
        if (me == null) return 0;
        touch(me.getId());
        return repo.countByRecipientIdAndReadFalse(me.getId());
    }

    /* ==================== presence ==================== */

    /** "I am here" — every open portal calls this about once a minute. */
    @Transactional
    public void heartbeat() {
        Employee me = currentOrNull();
        if (me != null) touch(me.getId());
    }

    /** Logging out turns the dot red straight away. */
    @Transactional
    public void offline() {
        Employee me = currentOrNull();
        if (me == null) return;
        presenceRepo.findByEmployeeId(me.getId()).ifPresent(p -> { p.setSignedIn(false); presenceRepo.save(p); });
    }

    private void touch(Long employeeId) {
        UserPresence p = presenceRepo.findByEmployeeId(employeeId)
                .orElseGet(() -> UserPresence.builder().employeeId(employeeId).build());
        p.setLastSeenAt(LocalDateTime.now());
        p.setSignedIn(true);
        presenceRepo.save(p);
    }

    private boolean isOnline(UserPresence p) {
        return p != null && p.isSignedIn() && p.getLastSeenAt() != null
                && p.getLastSeenAt().isAfter(LocalDateTime.now().minusSeconds(ONLINE_SECONDS));
    }

    /* ==================== one-to-one conversations ==================== */

    /** The thread with one colleague, oldest first. Opening it marks their messages read. */
    @Transactional
    public List<MessageDto> conversation(Long otherId) {
        Long me = me().getId();
        List<Message> unread = repo.findByRecipientIdAndSenderIdAndReadFalse(me, otherId);
        if (!unread.isEmpty()) {
            LocalDateTime now = LocalDateTime.now();
            unread.forEach(m -> { m.setRead(true); m.setReadAt(now); });
            repo.saveAll(unread);
        }
        List<Message> all = repo.conversation(me, otherId);
        int from = Math.max(0, all.size() - 300);
        return all.subList(from, all.size()).stream().map(MessageDto::of).toList();
    }

    @Transactional
    public MessageDto markRead(Long id) {
        Message m = mine(id);
        if (!m.isRead()) { m.setRead(true); m.setReadAt(LocalDateTime.now()); }
        return MessageDto.of(repo.save(m));
    }

    @Transactional
    public void markAllRead() {
        LocalDateTime now = LocalDateTime.now();
        List<Message> unread = repo.findByRecipientIdAndReadFalse(me().getId());
        unread.forEach(m -> { m.setRead(true); m.setReadAt(now); });
        repo.saveAll(unread);
    }

    @Transactional
    public void delete(Long id) { repo.delete(mine(id)); }

    @Transactional
    public MessageDto send(SendMessageRequest r) {
        if (r.recipientEmployeeId() == null) throw new IllegalArgumentException("Choose who the message is for");
        boolean noSubject = r.subject() == null || r.subject().isBlank();
        if (noSubject && (r.body() == null || r.body().isBlank())) throw new IllegalArgumentException("Write a message");
        Employee to = employeeRepo.findById(r.recipientEmployeeId())
                .orElseThrow(() -> new IllegalArgumentException("Employee not found: " + r.recipientEmployeeId()));
        Employee from = me();
        Message m = repo.save(Message.builder()
                .recipient(to).sender(from).senderName(from.getFullName())
                .kind("MESSAGE").module("GENERAL")
                .subject(trim(noSubject ? firstLine(r.body()) : r.subject().trim(), 250)).body(trim(r.body(), 3990))
                .build());
        return MessageDto.of(m);
    }

    /**
     * Every active employee, for the Messages side list: online dot, when they
     * were last seen, and how many unread messages they have sent me.
     */
    @Transactional
    public List<Map<String, Object>> people() {
        Employee me = currentOrNull();
        if (me != null) touch(me.getId());
        Map<Long, UserPresence> presence = new java.util.HashMap<>();
        presenceRepo.findAll().forEach(p -> presence.put(p.getEmployeeId(), p));
        Map<Long, Long> unreadFrom = new java.util.HashMap<>();
        /* Latest message with each person, either direction — the list is ordered by it. */
        Map<Long, Message> lastWith = new java.util.HashMap<>();
        if (me != null) {
            for (Message m : repo.findByRecipientIdAndReadFalse(me.getId()))
                if (m.getSender() != null) unreadFrom.merge(m.getSender().getId(), 1L, Long::sum);
            for (Message m : repo.findTop200ByRecipientIdOrderByCreatedAtDesc(me.getId()))
                if (m.getSender() != null) keepLatest(lastWith, m.getSender().getId(), m);
            for (Message m : repo.findTop200BySenderIdOrderByCreatedAtDesc(me.getId()))
                if (m.getRecipient() != null) keepLatest(lastWith, m.getRecipient().getId(), m);
        }
        final Long meId = me != null ? me.getId() : null;
        return employeeRepo.findAll().stream()
                .filter(e -> e.getStatus() == null || !"Inactive".equalsIgnoreCase(e.getStatus()))
                .filter(e -> me == null || !e.getId().equals(me.getId()))
                .map(e -> {
                    UserPresence p = presence.get(e.getId());
                    Map<String, Object> row = new java.util.LinkedHashMap<>();
                    row.put("id", e.getId());
                    row.put("name", e.getFullName());
                    row.put("designation", e.getDesignation() == null ? "" : e.getDesignation());
                    row.put("department", e.getDepartment() == null ? "" : e.getDepartment().getDepartmentName());
                    row.put("online", isOnline(p));
                    row.put("lastSeenAt", p != null ? p.getLastSeenAt() : null);
                    row.put("unread", unreadFrom.getOrDefault(e.getId(), 0L));
                    row.put("image", AuthService.toDataUrl(e.getImage()));
                    Message last = lastWith.get(e.getId());
                    row.put("lastMessageAt", last != null ? last.getCreatedAt() : null);
                    row.put("lastMessage", last != null ? preview(last) : null);
                    row.put("lastFromMe", last != null && last.getSender() != null && last.getSender().getId().equals(meId));
                    return row;
                })
                .sorted((a, b) -> {
                    /* Newest conversation first; people never messaged go below, online first. */
                    LocalDateTime la = (LocalDateTime) a.get("lastMessageAt"), lb = (LocalDateTime) b.get("lastMessageAt");
                    if (la != null || lb != null) {
                        if (la == null) return 1;
                        if (lb == null) return -1;
                        int byLast = lb.compareTo(la);
                        if (byLast != 0) return byLast;
                    }
                    int byOnline = Boolean.compare((Boolean) b.get("online"), (Boolean) a.get("online"));
                    if (byOnline != 0) return byOnline;
                    return ((String) a.get("name")).compareToIgnoreCase((String) b.get("name"));
                })
                .toList();
    }

    /** Remove an employee's messages before the employee record is deleted. */
    @Transactional
    public void forgetEmployee(Long employeeId) {
        repo.deleteAll(repo.findByRecipientId(employeeId));
        presenceRepo.findByEmployeeId(employeeId).ifPresent(presenceRepo::delete);
        List<Message> sent = repo.findBySenderId(employeeId);
        sent.forEach(m -> m.setSender(null));
        repo.saveAll(sent);
    }

    /* ==================== helpers ==================== */

    private Message mine(Long id) {
        Message m = repo.findById(id).orElseThrow(() -> new IllegalArgumentException("Message not found: " + id));
        if (!m.getRecipient().getId().equals(me().getId()))
            throw new IllegalArgumentException("This message is not yours");
        return m;
    }

    private Employee me() { return authService.currentEmployee(); }

    private Employee currentOrNull() {
        try { return authService.currentEmployee(); } catch (RuntimeException e) { return null; }
    }

    private static void keepLatest(Map<Long, Message> map, Long otherId, Message m) {
        Message cur = map.get(otherId);
        if (cur == null || (m.getCreatedAt() != null && cur.getCreatedAt() != null && m.getCreatedAt().isAfter(cur.getCreatedAt())))
            map.put(otherId, m);
    }

    /** One short line for the people list. */
    private static String preview(Message m) {
        String t = "MESSAGE".equals(m.getKind()) && m.getBody() != null && !m.getBody().isBlank() ? m.getBody() : m.getSubject();
        if (t == null) return "";
        t = t.replaceAll("\\s+", " ").trim();
        return t.length() > 60 ? t.substring(0, 60) + "…" : t;
    }

    private static String firstLine(String body) {
        String t = body.trim();
        int nl = t.indexOf('\n');
        String line = nl > 0 ? t.substring(0, nl) : t;
        return line.length() > 80 ? line.substring(0, 80) + "…" : line;
    }

    private static String trim(String s, int max) {
        if (s == null) return null;
        return s.length() > max ? s.substring(0, max) : s;
    }

    /** "Label: value" lines, skipping blanks — the body of a job message. */
    public static String lines(Object... labelValue) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i + 1 < labelValue.length; i += 2) {
            Object v = labelValue[i + 1];
            if (v == null || v.toString().isBlank()) continue;
            if (sb.length() > 0) sb.append('\n');
            sb.append(labelValue[i]).append(": ").append(v);
        }
        return sb.toString();
    }
}
