package com.rms.supplier;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface PurchaseOrderRepository extends JpaRepository<PurchaseOrder, UUID> {

    @Query("SELECT p FROM PurchaseOrder p WHERE p.branch.id = :branchId ORDER BY p.createdAt DESC")
    List<PurchaseOrder> findAllByBranchId(UUID branchId);

    @Query("SELECT p FROM PurchaseOrder p WHERE p.id = :id")
    Optional<PurchaseOrder> findById(UUID id);

    @Query("SELECT COALESCE(MAX(CAST(p.poNumber AS int)), 0) FROM PurchaseOrder p WHERE p.branch.id = :branchId")
    Integer findMaxPoNumber(UUID branchId);
}
