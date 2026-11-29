package com.rms.inventory;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Repository
public interface InventoryTransactionRepository extends JpaRepository<InventoryTransaction, UUID> {

    @Query("SELECT t FROM InventoryTransaction t WHERE t.branch.id = :branchId ORDER BY t.createdAt DESC")
    List<InventoryTransaction> findAllByBranchId(UUID branchId);

    @Query("SELECT t FROM InventoryTransaction t WHERE t.branch.id = :branchId AND t.transactionType = :type ORDER BY t.createdAt DESC")
    List<InventoryTransaction> findByBranchIdAndType(UUID branchId, String type);

    @Query("SELECT t FROM InventoryTransaction t WHERE t.ingredient.id = :ingredientId ORDER BY t.createdAt DESC")
    List<InventoryTransaction> findByIngredientId(UUID ingredientId);

    @Query("SELECT SUM(t.quantity * COALESCE(t.unitCost, 0)) FROM InventoryTransaction t WHERE t.branch.id = :branchId AND t.transactionType = 'STOCK_OUT' AND t.referenceType = 'ORDER' AND t.createdAt BETWEEN :start AND :end")
    Double sumCogsByBranchAndPeriod(UUID branchId, Instant start, Instant end);
}
