package com.rms.employee;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface PayrollRepository extends JpaRepository<Payroll, UUID> {

    @Query("SELECT p FROM Payroll p WHERE p.branch.id = :branchId ORDER BY p.payPeriodStart DESC")
    List<Payroll> findAllByBranchId(UUID branchId);
}
