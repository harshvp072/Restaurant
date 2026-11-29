package com.rms.table;

import com.rms.common.exception.RmsException;
import com.rms.common.response.ApiResponse;
import com.rms.restaurant.RestaurantBranch;
import com.rms.restaurant.RestaurantBranchRepository;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/branches/{branchId}/tables")
@RequiredArgsConstructor
@Tag(name = "Tables")
public class TableController {

    private final RestaurantTableRepository tableRepository;
    private final RestaurantBranchRepository branchRepository;

    @GetMapping
    public ResponseEntity<ApiResponse<List<RestaurantTable>>> getTables(
            @PathVariable UUID branchId,
            @RequestParam(required = false) String status) {
        List<RestaurantTable> tables;
        if (status != null) {
            tables = tableRepository.findByBranchIdAndStatus(branchId, status);
        } else {
            tables = tableRepository.findAllByBranchId(branchId);
        }
        return ResponseEntity.ok(ApiResponse.success(tables));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<RestaurantTable>> createTable(
            @PathVariable UUID branchId, @RequestBody Map<String, Object> body) {
        RestaurantBranch branch = branchRepository.findActiveById(branchId)
                .orElseThrow(() -> RmsException.notFound("Branch", branchId));

        RestaurantTable table = RestaurantTable.builder()
                .branch(branch)
                .tableNumber((String) body.get("tableNumber"))
                .capacity(Integer.parseInt(body.get("capacity").toString()))
                .floor((String) body.get("floor"))
                .posX(body.get("posX") != null ? Integer.parseInt(body.get("posX").toString()) : null)
                .posY(body.get("posY") != null ? Integer.parseInt(body.get("posY").toString()) : null)
                .build();

        return ResponseEntity.ok(ApiResponse.success(tableRepository.save(table), "Table created"));
    }

    @PutMapping("/{tableId}")
    public ResponseEntity<ApiResponse<RestaurantTable>> updateTable(
            @PathVariable UUID branchId, @PathVariable UUID tableId,
            @RequestBody Map<String, Object> body) {
        RestaurantTable table = tableRepository.findById(tableId)
                .filter(t -> t.getBranch().getId().equals(branchId))
                .orElseThrow(() -> RmsException.notFound("Table", tableId));

        if (body.get("tableNumber") != null) table.setTableNumber((String) body.get("tableNumber"));
        if (body.get("capacity") != null) table.setCapacity(Integer.parseInt(body.get("capacity").toString()));
        if (body.get("floor") != null) table.setFloor((String) body.get("floor"));

        return ResponseEntity.ok(ApiResponse.success(tableRepository.save(table), "Updated"));
    }

    @PutMapping("/{tableId}/status")
    public ResponseEntity<ApiResponse<RestaurantTable>> updateStatus(
            @PathVariable UUID branchId, @PathVariable UUID tableId,
            @RequestBody Map<String, String> body) {
        RestaurantTable table = tableRepository.findById(tableId)
                .filter(t -> t.getBranch().getId().equals(branchId))
                .orElseThrow(() -> RmsException.notFound("Table", tableId));
        table.setStatus(body.get("status"));
        return ResponseEntity.ok(ApiResponse.success(tableRepository.save(table), "Status updated"));
    }

    @DeleteMapping("/{tableId}")
    public ResponseEntity<ApiResponse<Void>> deleteTable(
            @PathVariable UUID branchId, @PathVariable UUID tableId) {
        RestaurantTable table = tableRepository.findById(tableId)
                .filter(t -> t.getBranch().getId().equals(branchId))
                .orElseThrow(() -> RmsException.notFound("Table", tableId));
        table.setActive(false);
        tableRepository.save(table);
        return ResponseEntity.ok(ApiResponse.success(null, "Deleted"));
    }
}
