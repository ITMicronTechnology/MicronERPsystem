package com.micron.backend.repository;

import com.micron.backend.entity.Item;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface ItemRepository extends JpaRepository<Item, Long> {

    Optional<Item> findBySerialIgnoreCase(String serial);

    boolean existsByItemCodeIgnoreCase(String itemCode);

<<<<<<< HEAD
    java.util.List<Item> findByNameIgnoreCase(String name);

=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
    /* ---- Office internal barcode / asset sticker ---- */

    boolean existsByOfficeSerialNo(String officeSerialNo);

    Optional<Item> findByOfficeSerialNo(String officeSerialNo);

    /**
     * Highest office serial already issued for a given YYMMDD day prefix, so a
     * new one can continue the sequence instead of colliding with it.
     */
    @Query("""
        select max(i.officeSerialNo) from Item i
        where i.officeSerialNo like concat(:dayPrefix, '%')
        """)
    String maxOfficeSerialForDay(@Param("dayPrefix") String dayPrefix);

    /**
     * Highest item code already issued for a CATEGORY-BRAND prefix
     * (e.g. "LAP-DEL-"), used to continue the per-prefix sequence.
     */
    @Query("""
        select max(i.itemCode) from Item i
        where i.itemCode like concat(:prefix, '%')
        """)
    String maxItemCodeForPrefix(@Param("prefix") String prefix);

    /**
     * Product search bar: search by serial, item name, invoice, source
     * (customer / supplier / 3rd-party name), brand or model no.
     */
    @Query("""
        select i from Item i
        where lower(i.serial)     like lower(concat('%', :q, '%'))
           or lower(i.name)       like lower(concat('%', :q, '%'))
           or lower(i.invoice)    like lower(concat('%', :q, '%'))
           or lower(i.sourceName) like lower(concat('%', :q, '%'))
           or lower(i.brand)      like lower(concat('%', :q, '%'))
           or lower(i.modelNo)    like lower(concat('%', :q, '%'))
        """)
    List<Item> search(@Param("q") String q);
}
