package com.rms.order;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface OrderRepository extends JpaRepository<Order, UUID> {

    @Query("SELECT o FROM Order o WHERE o.branch.id = :branchId ORDER BY o.createdAt DESC")
    List<Order> findAllByBranchId(UUID branchId);

    @Query("SELECT o FROM Order o WHERE o.branch.id = :branchId AND o.status = :status ORDER BY o.createdAt DESC")
    List<Order> findByBranchIdAndStatus(UUID branchId, OrderStatus status);

    @Query("SELECT o FROM Order o WHERE o.branch.id = :branchId AND o.status NOT IN ('COMPLETED', 'CANCELLED') ORDER BY o.createdAt DESC")
    List<Order> findActiveByBranchId(UUID branchId);

    @Query("SELECT o FROM Order o WHERE o.branch.id = :branchId AND o.createdAt BETWEEN :start AND :end ORDER BY o.createdAt DESC")
    List<Order> findByBranchIdAndPeriod(UUID branchId, Instant start, Instant end);

    @Query("SELECT SUM(o.totalAmount) FROM Order o WHERE o.branch.id = :branchId AND o.status = 'COMPLETED' AND o.createdAt BETWEEN :start AND :end")
    Double sumRevenueByBranchAndPeriod(UUID branchId, Instant start, Instant end);

    @Query("SELECT COUNT(o) FROM Order o WHERE o.branch.id = :branchId AND o.status = 'COMPLETED' AND o.createdAt BETWEEN :start AND :end")
    long countCompletedByBranchAndPeriod(UUID branchId, Instant start, Instant end);

    @Query("SELECT o.orderNumber FROM Order o WHERE o.branch.id = :branchId ORDER BY o.createdAt DESC LIMIT 1")
    Optional<String> findLastOrderNumberByBranchId(UUID branchId);
}
