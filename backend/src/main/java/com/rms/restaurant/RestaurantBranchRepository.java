package com.rms.restaurant;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface RestaurantBranchRepository extends JpaRepository<RestaurantBranch, UUID> {

    @Query("SELECT b FROM RestaurantBranch b WHERE b.restaurant.id = :restaurantId AND b.deletedAt IS NULL")
    List<RestaurantBranch> findAllByRestaurantId(UUID restaurantId);

    @Query("SELECT b FROM RestaurantBranch b WHERE b.id = :id AND b.deletedAt IS NULL")
    Optional<RestaurantBranch> findActiveById(UUID id);
}
