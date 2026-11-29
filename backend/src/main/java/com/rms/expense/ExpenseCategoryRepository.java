package com.rms.expense;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface ExpenseCategoryRepository extends JpaRepository<ExpenseCategory, UUID> {

    @Query("SELECT c FROM ExpenseCategory c WHERE c.branch.id = :branchId ORDER BY c.name")
    List<ExpenseCategory> findAllByBranchId(UUID branchId);
}
