package com.rms.recipe;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface RecipeRepository extends JpaRepository<Recipe, UUID> {

    @Query("SELECT r FROM Recipe r WHERE r.branch.id = :branchId AND r.deletedAt IS NULL ORDER BY r.name")
    List<Recipe> findAllByBranchId(UUID branchId);

    @Query("SELECT r FROM Recipe r WHERE r.id = :id AND r.deletedAt IS NULL")
    Optional<Recipe> findActiveById(UUID id);

    @Query("SELECT r FROM Recipe r WHERE r.menuItem.id = :menuItemId AND r.deletedAt IS NULL AND r.isActive = true")
    Optional<Recipe> findActiveByMenuItemId(UUID menuItemId);
}
