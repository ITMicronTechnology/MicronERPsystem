package com.micron.backend.dto;

/** Write a message to a colleague from the Messages page. */
public record SendMessageRequest(Long recipientEmployeeId, String subject, String body) {}
