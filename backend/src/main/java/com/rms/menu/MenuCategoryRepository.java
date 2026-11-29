package com.rms.menu;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface MenuCategoryRepository extends JpaRepository<MenuCategory, UUID> {

    @Query("SELECT c FROM MenuCategory c WHERE c.branch.id = :branchId AND c.deletedAt IS NULL ORDER BY c.sortOrder")
    List<MenuCategory> findAllByBranchId(UUID branchId);

    @Query("SELECT c FROM MenuCategory c WHERE c.id = :id AND c.deletedAt IS NULL")
    Optional<MenuCategory> findActiveById(UUID id);
}
