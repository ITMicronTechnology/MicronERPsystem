package com.micron.backend.repository;

import com.micron.backend.entity.SerialNumber;
import com.micron.backend.entity.SerialStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface SerialNumberRepository extends JpaRepository<SerialNumber, Long> {

    Optional<SerialNumber> findBySerialNoIgnoreCase(String serialNo);

    boolean existsBySerialNoIgnoreCase(String serialNo);

    boolean existsByBarcode(String barcode);
    java.util.Optional<SerialNumber> findByBarcode(String barcode);
    long countByItemId(Long itemId);

<<<<<<< HEAD
    /** How many serials already carry a format prefix, so the next unit number can follow on. */
    long countBySerialNoStartingWith(String prefix);

=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    List<SerialNumber> findByItemIdOrderByCreatedAtDesc(Long itemId);

    List<SerialNumber> findByStatusOrderByCreatedAtDesc(SerialStatus status);

    @Query("""
        select s from SerialNumber s
        where lower(s.serialNo) like lower(concat('%', :q, '%'))
           or lower(coalesce(s.imei,'')) like lower(concat('%', :q, '%'))
        order by s.createdAt desc
        """)
    List<SerialNumber> search(@Param("q") String q);
<<<<<<< HEAD

    java.util.List<com.micron.backend.entity.SerialNumber> findByItemId(Long itemId);
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
}
