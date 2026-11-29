package com.rms.reservation;

import com.rms.common.exception.RmsException;
import com.rms.common.response.ApiResponse;
import com.rms.restaurant.RestaurantBranch;
import com.rms.restaurant.RestaurantBranchRepository;
import com.rms.table.RestaurantTable;
import com.rms.table.RestaurantTableRepository;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/branches/{branchId}/reservations")
@RequiredArgsConstructor
@Tag(name = "Reservations")
public class ReservationController {

    private final ReservationRepository reservationRepository;
    private final RestaurantBranchRepository branchRepository;
    private final RestaurantTableRepository tableRepository;

    @GetMapping
    public ResponseEntity<ApiResponse<List<Reservation>>> getReservations(@PathVariable UUID branchId) {
        return ResponseEntity.ok(ApiResponse.success(reservationRepository.findAllByBranchId(branchId)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<Reservation>> create(
            @PathVariable UUID branchId, @RequestBody Map<String, Object> body) {
        RestaurantBranch branch = branchRepository.findActiveById(branchId)
                .orElseThrow(() -> RmsException.notFound("Branch", branchId));

        RestaurantTable table = null;
        if (body.get("tableId") != null && !((String) body.get("tableId")).isEmpty()) {
            table = tableRepository.findById(UUID.fromString((String) body.get("tableId"))).orElse(null);
        }

        Reservation res = Reservation.builder()
                .branch(branch)
                .table(table)
                .customerName((String) body.get("customerName"))
                .customerPhone((String) body.get("customerPhone"))
                .partySize(Integer.parseInt(body.get("partySize").toString()))
                .reservationDate(LocalDate.parse((String) body.get("reservationDate")))
                .reservationTime(LocalTime.parse((String) body.get("reservationTime")))
                .specialRequests((String) body.get("specialRequests"))
                .build();

        if (body.get("customerId") != null) {
            res.setCustomerId(UUID.fromString((String) body.get("customerId")));
        }

        return ResponseEntity.ok(ApiResponse.success(reservationRepository.save(res), "Reservation created"));
    }

    @PutMapping("/{reservationId}")
    public ResponseEntity<ApiResponse<Reservation>> update(
            @PathVariable UUID branchId, @PathVariable UUID reservationId,
            @RequestBody Map<String, Object> body) {
        Reservation res = reservationRepository.findById(reservationId)
                .filter(r -> r.getBranch().getId().equals(branchId))
                .orElseThrow(() -> RmsException.notFound("Reservation", reservationId));

        if (body.get("status") != null) res.setStatus((String) body.get("status"));
        if (body.get("specialRequests") != null) res.setSpecialRequests((String) body.get("specialRequests"));
        if (body.get("partySize") != null) res.setPartySize(Integer.parseInt(body.get("partySize").toString()));
        if (body.get("tableId") != null) {
            tableRepository.findById(UUID.fromString((String) body.get("tableId")))
                    .ifPresent(res::setTable);
        }

        return ResponseEntity.ok(ApiResponse.success(reservationRepository.save(res), "Updated"));
    }

    @PutMapping("/{reservationId}/status")
    public ResponseEntity<ApiResponse<Reservation>> updateStatus(
            @PathVariable UUID branchId, @PathVariable UUID reservationId,
            @RequestBody Map<String, String> body) {
        Reservation res = reservationRepository.findById(reservationId)
                .filter(r -> r.getBranch().getId().equals(branchId))
                .orElseThrow(() -> RmsException.notFound("Reservation", reservationId));
        res.setStatus(body.get("status"));
        return ResponseEntity.ok(ApiResponse.success(reservationRepository.save(res), "Status updated"));
    }
}
