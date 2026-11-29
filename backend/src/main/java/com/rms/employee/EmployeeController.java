package com.rms.employee;

import com.rms.common.exception.RmsException;
import com.rms.common.response.ApiResponse;
import com.rms.restaurant.RestaurantBranch;
import com.rms.restaurant.RestaurantBranchRepository;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequiredArgsConstructor
@Tag(name = "Employees")
public class EmployeeController {

    private final EmployeeRepository employeeRepository;
    private final AttendanceRepository attendanceRepository;
    private final PayrollRepository payrollRepository;
    private final ShiftRepository shiftRepository;
    private final RestaurantBranchRepository branchRepository;

    // ── EMPLOYEES ─────────────────────────────────────────────

    @GetMapping("/api/v1/branches/{branchId}/employees")
    public ResponseEntity<ApiResponse<List<Employee>>> getEmployees(@PathVariable UUID branchId) {
        return ResponseEntity.ok(ApiResponse.success(employeeRepository.findAllByBranchId(branchId)));
    }

    @PostMapping("/api/v1/branches/{branchId}/employees")
    public ResponseEntity<ApiResponse<Employee>> createEmployee(
            @PathVariable UUID branchId, @RequestBody Map<String, Object> body) {
        RestaurantBranch branch = branchRepository.findActiveById(branchId)
                .orElseThrow(() -> RmsException.notFound("Branch", branchId));

        Employee emp = Employee.builder()
                .branch(branch)
                .firstName((String) body.get("firstName"))
                .lastName((String) body.get("lastName"))
                .phone((String) body.get("phone"))
                .email((String) body.get("email"))
                .address((String) body.get("address"))
                .jobTitle((String) body.getOrDefault("jobTitle", "Staff"))
                .employmentType((String) body.getOrDefault("employmentType", "FULL_TIME"))
                .joiningDate(body.get("joiningDate") != null
                        ? LocalDate.parse((String) body.get("joiningDate")) : LocalDate.now())
                .basicSalary(body.get("basicSalary") != null
                        ? new BigDecimal(body.get("basicSalary").toString()) : BigDecimal.ZERO)
                .emergencyContactName((String) body.get("emergencyContactName"))
                .emergencyContactPhone((String) body.get("emergencyContactPhone"))
                .build();

        return ResponseEntity.ok(ApiResponse.success(employeeRepository.save(emp), "Employee created"));
    }

    @GetMapping("/api/v1/branches/{branchId}/employees/{empId}")
    public ResponseEntity<ApiResponse<Employee>> getEmployee(
            @PathVariable UUID branchId, @PathVariable UUID empId) {
        Employee emp = employeeRepository.findActiveById(empId)
                .filter(e -> e.getBranch().getId().equals(branchId))
                .orElseThrow(() -> RmsException.notFound("Employee", empId));
        return ResponseEntity.ok(ApiResponse.success(emp));
    }

    @PutMapping("/api/v1/branches/{branchId}/employees/{empId}")
    public ResponseEntity<ApiResponse<Employee>> updateEmployee(
            @PathVariable UUID branchId, @PathVariable UUID empId,
            @RequestBody Map<String, Object> body) {
        Employee emp = employeeRepository.findActiveById(empId)
                .filter(e -> e.getBranch().getId().equals(branchId))
                .orElseThrow(() -> RmsException.notFound("Employee", empId));
        if (body.get("firstName") != null) emp.setFirstName((String) body.get("firstName"));
        if (body.get("lastName") != null) emp.setLastName((String) body.get("lastName"));
        if (body.get("phone") != null) emp.setPhone((String) body.get("phone"));
        if (body.get("email") != null) emp.setEmail((String) body.get("email"));
        if (body.get("jobTitle") != null) emp.setJobTitle((String) body.get("jobTitle"));
        if (body.get("basicSalary") != null) emp.setBasicSalary(new BigDecimal(body.get("basicSalary").toString()));
        if (body.get("employmentType") != null) emp.setEmploymentType((String) body.get("employmentType"));
        if (body.get("employmentStatus") != null) emp.setEmploymentStatus((String) body.get("employmentStatus"));
        return ResponseEntity.ok(ApiResponse.success(employeeRepository.save(emp), "Updated"));
    }

    @DeleteMapping("/api/v1/branches/{branchId}/employees/{empId}")
    public ResponseEntity<ApiResponse<Void>> deleteEmployee(
            @PathVariable UUID branchId, @PathVariable UUID empId) {
        Employee emp = employeeRepository.findActiveById(empId)
                .filter(e -> e.getBranch().getId().equals(branchId))
                .orElseThrow(() -> RmsException.notFound("Employee", empId));
        emp.softDelete();
        employeeRepository.save(emp);
        return ResponseEntity.ok(ApiResponse.success(null, "Deleted"));
    }

    // ── ATTENDANCE ────────────────────────────────────────────

    @GetMapping("/api/v1/branches/{branchId}/attendance")
    public ResponseEntity<ApiResponse<List<Attendance>>> getAttendance(
            @PathVariable UUID branchId,
            @RequestParam(required = false) String date) {
        List<Attendance> records;
        if (date != null) {
            records = attendanceRepository.findByBranchIdAndDate(branchId, LocalDate.parse(date));
        } else {
            records = attendanceRepository.findByBranchIdAndDate(branchId, LocalDate.now());
        }
        return ResponseEntity.ok(ApiResponse.success(records));
    }

    @PostMapping("/api/v1/branches/{branchId}/attendance/check-in")
    public ResponseEntity<ApiResponse<Attendance>> checkIn(
            @PathVariable UUID branchId, @RequestBody Map<String, Object> body) {
        UUID empId = UUID.fromString((String) body.get("employeeId"));
        Employee emp = employeeRepository.findActiveById(empId)
                .orElseThrow(() -> RmsException.notFound("Employee", empId));
        RestaurantBranch branch = branchRepository.findActiveById(branchId)
                .orElseThrow(() -> RmsException.notFound("Branch", branchId));

        LocalDate today = LocalDate.now();
        Attendance att = attendanceRepository.findByEmployeeIdAndAttendanceDate(empId, today)
                .orElse(Attendance.builder().employee(emp).branch(branch).attendanceDate(today).build());

        att.setCheckIn(Instant.now());
        att.setStatus("PRESENT");
        return ResponseEntity.ok(ApiResponse.success(attendanceRepository.save(att), "Checked in"));
    }

    @PostMapping("/api/v1/branches/{branchId}/attendance/check-out")
    public ResponseEntity<ApiResponse<Attendance>> checkOut(
            @PathVariable UUID branchId, @RequestBody Map<String, Object> body) {
        UUID empId = UUID.fromString((String) body.get("employeeId"));
        LocalDate today = LocalDate.now();
        Attendance att = attendanceRepository.findByEmployeeIdAndAttendanceDate(empId, today)
                .orElseThrow(() -> RmsException.badRequest("No check-in found for today"));
        att.setCheckOut(Instant.now());
        return ResponseEntity.ok(ApiResponse.success(attendanceRepository.save(att), "Checked out"));
    }

    // ── SHIFTS ────────────────────────────────────────────────

    @GetMapping("/api/v1/branches/{branchId}/shifts")
    public ResponseEntity<ApiResponse<List<Shift>>> getShifts(@PathVariable UUID branchId) {
        return ResponseEntity.ok(ApiResponse.success(shiftRepository.findAllByBranchId(branchId)));
    }

    @PostMapping("/api/v1/branches/{branchId}/shifts")
    public ResponseEntity<ApiResponse<Shift>> createShift(
            @PathVariable UUID branchId, @RequestBody Map<String, Object> body) {
        RestaurantBranch branch = branchRepository.findActiveById(branchId)
                .orElseThrow(() -> RmsException.notFound("Branch", branchId));
        Shift shift = Shift.builder()
                .branch(branch)
                .name((String) body.get("name"))
                .startTime(LocalTime.parse((String) body.get("startTime")))
                .endTime(LocalTime.parse((String) body.get("endTime")))
                .build();
        return ResponseEntity.ok(ApiResponse.success(shiftRepository.save(shift), "Shift created"));
    }

    @DeleteMapping("/api/v1/branches/{branchId}/shifts/{shiftId}")
    public ResponseEntity<ApiResponse<Void>> deleteShift(
            @PathVariable UUID branchId, @PathVariable UUID shiftId) {
        shiftRepository.deleteById(shiftId);
        return ResponseEntity.ok(ApiResponse.success(null, "Deleted"));
    }

    // ── PAYROLL ───────────────────────────────────────────────

    @GetMapping("/api/v1/branches/{branchId}/payroll")
    public ResponseEntity<ApiResponse<List<Payroll>>> getPayroll(@PathVariable UUID branchId) {
        return ResponseEntity.ok(ApiResponse.success(payrollRepository.findAllByBranchId(branchId)));
    }

    @PostMapping("/api/v1/branches/{branchId}/payroll/process")
    public ResponseEntity<ApiResponse<List<Payroll>>> processPayroll(
            @PathVariable UUID branchId, @RequestBody Map<String, Object> body) {
        RestaurantBranch branch = branchRepository.findActiveById(branchId)
                .orElseThrow(() -> RmsException.notFound("Branch", branchId));

        LocalDate start = LocalDate.parse((String) body.get("payPeriodStart"));
        LocalDate end = LocalDate.parse((String) body.get("payPeriodEnd"));

        List<Employee> employees = employeeRepository.findAllByBranchId(branchId)
                .stream().filter(e -> "ACTIVE".equals(e.getEmploymentStatus())).toList();

        List<Payroll> payrolls = employees.stream().map(emp -> {
            BigDecimal basic = emp.getBasicSalary();
            BigDecimal deductions = basic.multiply(BigDecimal.valueOf(0.12)); // 12% PF
            BigDecimal gross = basic;
            BigDecimal net = gross.subtract(deductions);

            return Payroll.builder()
                    .branch(branch)
                    .employee(emp)
                    .payPeriodStart(start)
                    .payPeriodEnd(end)
                    .basicSalary(basic)
                    .overtimePay(BigDecimal.ZERO)
                    .allowances(BigDecimal.ZERO)
                    .deductions(deductions)
                    .grossPay(gross)
                    .netPay(net)
                    .status("DRAFT")
                    .build();
        }).toList();

        return ResponseEntity.ok(ApiResponse.success(payrollRepository.saveAll(payrolls), "Payroll processed"));
    }
}
