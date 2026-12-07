package com.micron.backend.repository;

import com.micron.backend.entity.Client;
import com.micron.backend.entity.CustomerType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface ClientRepository extends JpaRepository<Client, Long> {

    Optional<Client> findByCustomerCodeIgnoreCase(String customerCode);

    boolean existsByCustomerCodeIgnoreCase(String customerCode);

    List<Client> findAllByOrderByIdDesc();

    /** Everyone registered since the given instant - the "New Customers" tile. */
    List<Client> findByRegisteredDateGreaterThanEqualOrderByRegisteredDateDesc(LocalDateTime from);

    long countByStatusIgnoreCase(String status);

    long countByCustomerType(CustomerType customerType);
}
