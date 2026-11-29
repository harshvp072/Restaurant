package com.rms.menu;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface MenuItemRepository extends JpaRepository<MenuItem, UUID> {

    @Query("SELECT m FROM MenuItem m WHERE m.branch.id = :branchId AND m.deletedAt IS NULL ORDER BY m.sortOrder, m.name")
    List<MenuItem> findAllByBranchId(UUID branchId);

    @Query("SELECT m FROM MenuItem m WHERE m.branch.id = :branchId AND m.isAvailable = true AND m.deletedAt IS NULL ORDER BY m.sortOrder")
    List<MenuItem> findAvailableByBranchId(UUID branchId);

    @Query("SELECT m FROM MenuItem m WHERE m.id = :id AND m.deletedAt IS NULL")
    Optional<MenuItem> findActiveById(UUID id);
}
