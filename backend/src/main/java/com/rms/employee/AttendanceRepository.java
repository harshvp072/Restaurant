package com.rms.employee;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface AttendanceRepository extends JpaRepository<Attendance, UUID> {

    @Query("SELECT a FROM Attendance a WHERE a.branch.id = :branchId ORDER BY a.attendanceDate DESC, a.employee.firstName")
    List<Attendance> findAllByBranchId(UUID branchId);

    @Query("SELECT a FROM Attendance a WHERE a.branch.id = :branchId AND a.attendanceDate = :date ORDER BY a.employee.firstName")
    List<Attendance> findByBranchIdAndDate(UUID branchId, LocalDate date);

    Optional<Attendance> findByEmployeeIdAndAttendanceDate(UUID employeeId, LocalDate date);

    @Query("SELECT COUNT(a) FROM Attendance a WHERE a.branch.id = :branchId AND a.attendanceDate = :date AND a.status = 'PRESENT'")
    long countPresentByBranchAndDate(UUID branchId, LocalDate date);
}
