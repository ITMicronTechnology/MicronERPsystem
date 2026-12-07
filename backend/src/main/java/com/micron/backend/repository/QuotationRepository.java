package com.micron.backend.repository;

import com.micron.backend.entity.Quotation;
import com.micron.backend.entity.QuoteChannel;
import org.springframework.data.jpa.repository.JpaRepository;
<<<<<<< HEAD
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

/**
 * Every query that hands a Quotation back to the web layer fetch-joins its
 * lines on purpose: open-in-view is off, so a lazy collection would already be
 * detached by the time Jackson serialises it. `distinct` keeps the collection
 * fetch join from duplicating the parent rows.
 */
public interface QuotationRepository extends JpaRepository<Quotation, Long> {

    boolean existsByQuotationNo(String quotationNo);

    boolean existsByOurReference(String ourReference);

    /** How many letters already carry today's MTH/YY/MM/DD- prefix. */
    long countByOurReferenceStartingWith(String prefix);

    @Query("""
        select distinct q from Quotation q
        left join fetch q.lines
        where q.channel = :channel
        order by q.createdAt desc
        """)
    List<Quotation> findByChannelOrderByCreatedAtDesc(@Param("channel") QuoteChannel channel);

    @Query("""
        select distinct q from Quotation q
        left join fetch q.lines
        order by q.createdAt desc
        """)
    List<Quotation> findAllByOrderByCreatedAtDesc();

    /** Single quotation with its lines already loaded - used by get / print. */
    @Query("""
        select distinct q from Quotation q
        left join fetch q.lines
        where q.id = :id
        """)
    Optional<Quotation> findWithLines(@Param("id") Long id);

=======
import java.util.List;

public interface QuotationRepository extends JpaRepository<Quotation, Long> {
    boolean existsByQuotationNo(String quotationNo);
    List<Quotation> findByChannelOrderByCreatedAtDesc(QuoteChannel channel);
    List<Quotation> findAllByOrderByCreatedAtDesc();
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    long countByChannel(QuoteChannel channel);
}
