package com.micron.backend.controller;

import com.micron.backend.dto.MessageDto;
import com.micron.backend.dto.SendMessageRequest;
import com.micron.backend.service.MessageService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * The signed-in user's messages and notifications. /api/messages falls under
 * anyRequest().authenticated(), so every portal can use it.
 */
@RestController
@RequestMapping("/api/messages")
@RequiredArgsConstructor
public class MessageController {

    private final MessageService service;

    @GetMapping
    public List<MessageDto> inbox() { return service.inbox(); }

    @GetMapping("/sent")
    public List<MessageDto> sent() { return service.sent(); }

    @GetMapping("/unread-count")
    public Map<String, Long> unread() { return Map.of("count", service.unreadCount()); }

    @GetMapping("/people")
    public List<Map<String, Object>> people() { return service.people(); }

    /** One-to-one thread with a colleague (marks their messages read). */
    @GetMapping("/with/{employeeId}")
    public List<MessageDto> conversation(@PathVariable Long employeeId) { return service.conversation(employeeId); }

    @PostMapping("/heartbeat")
    public void heartbeat() { service.heartbeat(); }

    @PostMapping("/offline")
    public void offline() { service.offline(); }

    @PostMapping
    public MessageDto send(@RequestBody SendMessageRequest r) { return service.send(r); }

    @PutMapping("/{id}/read")
    public MessageDto read(@PathVariable Long id) { return service.markRead(id); }

    @PutMapping("/read-all")
    public void readAll() { service.markAllRead(); }

    @DeleteMapping("/{id}")
    public void delete(@PathVariable Long id) { service.delete(id); }
}
