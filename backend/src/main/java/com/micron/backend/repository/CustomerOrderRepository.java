package com.micron.backend.repository;

import com.micron.backend.entity.CustomerOrder;
import com.micron.backend.entity.OrderDeliveryStatus;
import com.micron.backend.entity.OrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;

/**
 * Every list query fetch-joins the order lines on purpose: open-in-view is off,
 * so a lazy collection would already be detached by the time the response is
 * serialised (or the dashboard counts its units).
 */
public interface CustomerOrderRepository extends JpaRepository<CustomerOrder, Long> {

    /** One customer's orders, newest first. */
    @Query("""
        select distinct o from CustomerOrder o
        left join fetch o.lines
        where o.client.id = :clientId
        order by o.orderDate desc
        """)
    List<CustomerOrder> findByClientIdOrderByOrderDateDesc(@Param("clientId") Long clientId);

    @Query("""
        select distinct o from CustomerOrder o
        left join fetch o.lines
        order by o.createdAt desc
        """)
    List<CustomerOrder> findAllByOrderByCreatedAtDesc();

    /** Orders dated inside a window, cancellations excluded - the top customers ranking. */
    @Query("""
        select distinct o from CustomerOrder o
        left join fetch o.lines
        where o.orderDate >= :from
          and o.orderDate <= :to
          and o.status <> :excluded
        """)
    List<CustomerOrder> findPlacedBetween(@Param("from") LocalDate from,
                                          @Param("to") LocalDate to,
                                          @Param("excluded") OrderStatus excluded);

    boolean existsByOrderNo(String orderNo);

    long countByStatus(OrderStatus status);

    long countByDeliveryStatus(OrderDeliveryStatus deliveryStatus);
}
