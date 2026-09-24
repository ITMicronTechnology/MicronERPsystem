package com.micron.backend.repository;

import com.micron.backend.entity.CollectionItem;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CollectionItemRepository extends JpaRepository<CollectionItem, Long> {

    java.util.List<CollectionItem> findByResponseId(Long responseId);
}
