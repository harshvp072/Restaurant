package com.rms.employee;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface EmployeeRepository extends JpaRepository<Employee, UUID> {

    @Query("SELECT e FROM Employee e WHERE e.branch.id = :branchId AND e.deletedAt IS NULL ORDER BY e.firstName")
    List<Employee> findAllByBranchId(UUID branchId);

    @Query("SELECT e FROM Employee e WHERE e.id = :id AND e.deletedAt IS NULL")
    Optional<Employee> findActiveById(UUID id);

    @Query("SELECT COUNT(e) FROM Employee e WHERE e.branch.id = :branchId AND e.employmentStatus = 'ACTIVE' AND e.deletedAt IS NULL")
    long countActiveByBranchId(UUID branchId);
}
