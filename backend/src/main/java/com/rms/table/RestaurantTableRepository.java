package com.rms.table;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface RestaurantTableRepository extends JpaRepository<RestaurantTable, UUID> {

    @Query("SELECT t FROM RestaurantTable t WHERE t.branch.id = :branchId AND t.isActive = true")
    List<RestaurantTable> findAllByBranchId(UUID branchId);

    @Query("SELECT t FROM RestaurantTable t WHERE t.branch.id = :branchId AND t.status = :status AND t.isActive = true")
    List<RestaurantTable> findByBranchIdAndStatus(UUID branchId, String status);
}
