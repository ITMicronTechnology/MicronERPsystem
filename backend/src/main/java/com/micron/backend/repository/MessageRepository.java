package com.micron.backend.repository;

import com.micron.backend.entity.Message;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface MessageRepository extends JpaRepository<Message, Long> {

    List<Message> findTop200ByRecipientIdOrderByCreatedAtDesc(Long employeeId);

    List<Message> findTop200BySenderIdOrderByCreatedAtDesc(Long employeeId);

    long countByRecipientIdAndReadFalse(Long employeeId);

    List<Message> findByRecipientIdAndReadFalse(Long employeeId);

    List<Message> findByRecipientId(Long employeeId);

    List<Message> findBySenderId(Long employeeId);

    /** Every message between two people, oldest first - one chat thread. */
    @Query("""
        select m from Message m
        where (m.sender.id = :me and m.recipient.id = :other)
           or (m.sender.id = :other and m.recipient.id = :me)
        order by m.createdAt asc
        """)
    List<Message> conversation(@Param("me") Long me, @Param("other") Long other);

    List<Message> findByRecipientIdAndSenderIdAndReadFalse(Long recipientId, Long senderId);
}
