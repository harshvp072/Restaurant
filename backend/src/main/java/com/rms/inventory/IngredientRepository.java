package com.rms.inventory;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface IngredientRepository extends JpaRepository<Ingredient, UUID> {

    @Query("SELECT i FROM Ingredient i WHERE i.branch.id = :branchId AND i.deletedAt IS NULL ORDER BY i.name")
    List<Ingredient> findAllByBranchId(UUID branchId);

    @Query("SELECT i FROM Ingredient i WHERE i.id = :id AND i.deletedAt IS NULL")
    Optional<Ingredient> findActiveById(UUID id);

    @Query("SELECT i FROM Ingredient i WHERE i.branch.id = :branchId AND i.deletedAt IS NULL AND i.currentStock <= i.minStockLevel")
    List<Ingredient> findLowStockByBranchId(UUID branchId);

    @Query("SELECT COUNT(i) FROM Ingredient i WHERE i.branch.id = :branchId AND i.deletedAt IS NULL")
    long countByBranchId(UUID branchId);
}
