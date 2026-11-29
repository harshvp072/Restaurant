package com.rms.restaurant;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface RestaurantRepository extends JpaRepository<Restaurant, UUID> {

    @Query("SELECT r FROM Restaurant r WHERE r.owner.id = :ownerId AND r.deletedAt IS NULL")
    List<Restaurant> findAllByOwnerId(UUID ownerId);
}
