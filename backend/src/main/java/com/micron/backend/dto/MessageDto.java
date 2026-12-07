package com.micron.backend.dto;

import com.micron.backend.entity.Message;

import java.time.LocalDateTime;

/** A message as the inbox and the top-bar notifications show it. */
public record MessageDto(
        Long id,
        String kind,
        String module,
        String subject,
        String body,
        String refNo,
        String link,
        boolean read,
        LocalDateTime readAt,
        LocalDateTime createdAt,
        Long senderId,
        String senderName,
        Long recipientId,
        String recipientName
) {
    public static MessageDto of(Message m) {
        return new MessageDto(
                m.getId(), m.getKind(), m.getModule(), m.getSubject(), m.getBody(), m.getRefNo(), m.getLink(),
                m.isRead(), m.getReadAt(), m.getCreatedAt(),
                m.getSender() != null ? m.getSender().getId() : null,
                m.getSenderName() != null ? m.getSenderName() : "Micron ERP",
                m.getRecipient() != null ? m.getRecipient().getId() : null,
                m.getRecipient() != null ? m.getRecipient().getFullName() : null);
    }
}
