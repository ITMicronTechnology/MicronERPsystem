package com.micron.backend.repository;

import com.micron.backend.entity.CustomerCommunication;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CustomerCommunicationRepository extends JpaRepository<CustomerCommunication, Long> {

    List<CustomerCommunication> findByClientIdOrderByCommunicatedOnDesc(Long clientId);

    List<CustomerCommunication> findAllByOrderByCommunicatedOnDesc();
}
