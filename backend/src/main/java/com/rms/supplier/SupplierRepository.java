package com.rms.supplier;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface SupplierRepository extends JpaRepository<Supplier, UUID> {

    @Query("SELECT s FROM Supplier s WHERE s.branch.id = :branchId AND s.deletedAt IS NULL ORDER BY s.name")
    List<Supplier> findAllByBranchId(UUID branchId);

    @Query("SELECT s FROM Supplier s WHERE s.id = :id AND s.deletedAt IS NULL")
    Optional<Supplier> findActiveById(UUID id);
}
