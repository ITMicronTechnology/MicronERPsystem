package com.micron.backend.repository;

import com.micron.backend.entity.Quotation;
import com.micron.backend.entity.QuoteChannel;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface QuotationRepository extends JpaRepository<Quotation, Long> {
    boolean existsByQuotationNo(String quotationNo);
    List<Quotation> findByChannelOrderByCreatedAtDesc(QuoteChannel channel);
    List<Quotation> findAllByOrderByCreatedAtDesc();
    long countByChannel(QuoteChannel channel);
}
