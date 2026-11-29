package com.rms.expense;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Repository
public interface ExpenseRepository extends JpaRepository<Expense, UUID> {

    @Query("SELECT e FROM Expense e WHERE e.branch.id = :branchId AND e.deletedAt IS NULL ORDER BY e.expenseDate DESC")
    List<Expense> findAllByBranchId(UUID branchId);

    @Query("SELECT e FROM Expense e WHERE e.branch.id = :branchId AND e.expenseDate BETWEEN :start AND :end AND e.deletedAt IS NULL ORDER BY e.expenseDate DESC")
    List<Expense> findByBranchIdAndPeriod(UUID branchId, LocalDate start, LocalDate end);

    @Query("SELECT SUM(e.amount) FROM Expense e WHERE e.branch.id = :branchId AND e.expenseDate BETWEEN :start AND :end AND e.deletedAt IS NULL")
    Double sumByBranchAndPeriod(UUID branchId, LocalDate start, LocalDate end);
}
