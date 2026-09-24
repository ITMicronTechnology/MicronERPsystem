package com.micron.backend.repository;

import com.micron.backend.entity.CustomerInvoice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface CustomerInvoiceRepository extends JpaRepository<CustomerInvoice, Long> {

    List<CustomerInvoice> findByClientIdOrderByInvoiceDateDesc(Long clientId);

    List<CustomerInvoice> findAllByOrderByInvoiceDateDesc();

    /** Invoices raised against one order - unlinked when that order is deleted. */
    @Query("select i from CustomerInvoice i where i.order.id = :orderId")
    List<CustomerInvoice> findForOrder(@Param("orderId") Long orderId);

    boolean existsByInvoiceNo(String invoiceNo);
}
