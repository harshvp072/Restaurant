package com.rms.reservation;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface ReservationRepository extends JpaRepository<Reservation, UUID> {

    @Query("SELECT r FROM Reservation r WHERE r.branch.id = :branchId ORDER BY r.reservationDate, r.reservationTime")
    List<Reservation> findAllByBranchId(UUID branchId);
}
