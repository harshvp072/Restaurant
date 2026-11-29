package com.rms.inventory;

import com.rms.auth.User;
import com.rms.common.response.ApiResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequiredArgsConstructor
@Tag(name = "Inventory")
public class InventoryController {

    private final InventoryService inventoryService;

    // ===== INGREDIENTS =====

    @GetMapping("/api/v1/branches/{branchId}/ingredients")
    public ResponseEntity<ApiResponse<List<Ingredient>>> getIngredients(@PathVariable UUID branchId) {
        return ResponseEntity.ok(ApiResponse.success(inventoryService.getIngredients(branchId)));
    }

    @GetMapping("/api/v1/branches/{branchId}/ingredients/low-stock")
    public ResponseEntity<ApiResponse<List<Ingredient>>> getLowStock(@PathVariable UUID branchId) {
        return ResponseEntity.ok(ApiResponse.success(inventoryService.getLowStockIngredients(branchId)));
    }

    @GetMapping("/api/v1/branches/{branchId}/ingredients/{ingredientId}")
    public ResponseEntity<ApiResponse<Ingredient>> getIngredient(@PathVariable UUID branchId, @PathVariable UUID ingredientId) {
        return ResponseEntity.ok(ApiResponse.success(inventoryService.getIngredient(branchId, ingredientId)));
    }

    @PostMapping("/api/v1/branches/{branchId}/ingredients")
    @PreAuthorize("hasAnyRole('INVENTORY_MANAGER', 'MANAGER', 'OWNER', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<Ingredient>> createIngredient(
            @PathVariable UUID branchId, @RequestBody Map<String, Object> body) {
        Ingredient ingredient = inventoryService.createIngredient(
                branchId,
                (String) body.get("name"),
                (String) body.get("baseUnit"),
                body.get("categoryId") != null ? UUID.fromString((String) body.get("categoryId")) : null,
                body.get("minStockLevel") != null ? new BigDecimal(body.get("minStockLevel").toString()) : null,
                body.get("maxStockLevel") != null ? new BigDecimal(body.get("maxStockLevel").toString()) : null,
                body.get("latestPurchaseCost") != null ? new BigDecimal(body.get("latestPurchaseCost").toString()) : null,
                (String) body.get("storageLocation")
        );
        return ResponseEntity.ok(ApiResponse.success(ingredient, "Ingredient created"));
    }

    @PutMapping("/api/v1/branches/{branchId}/ingredients/{ingredientId}")
    @PreAuthorize("hasAnyRole('INVENTORY_MANAGER', 'MANAGER', 'OWNER', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<Ingredient>> updateIngredient(
            @PathVariable UUID branchId, @PathVariable UUID ingredientId,
            @RequestBody Map<String, Object> body) {
        Ingredient ingredient = inventoryService.updateIngredient(
                branchId, ingredientId,
                (String) body.get("name"),
                (String) body.get("baseUnit"),
                body.get("categoryId") != null ? UUID.fromString((String) body.get("categoryId")) : null,
                body.get("minStockLevel") != null ? new BigDecimal(body.get("minStockLevel").toString()) : null,
                body.get("maxStockLevel") != null ? new BigDecimal(body.get("maxStockLevel").toString()) : null,
                body.get("latestPurchaseCost") != null ? new BigDecimal(body.get("latestPurchaseCost").toString()) : null,
                (String) body.get("storageLocation")
        );
        return ResponseEntity.ok(ApiResponse.success(ingredient, "Updated"));
    }

    @DeleteMapping("/api/v1/branches/{branchId}/ingredients/{ingredientId}")
    @PreAuthorize("hasAnyRole('MANAGER', 'OWNER', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<Void>> deleteIngredient(@PathVariable UUID branchId, @PathVariable UUID ingredientId) {
        inventoryService.deleteIngredient(branchId, ingredientId);
        return ResponseEntity.ok(ApiResponse.success(null, "Deleted"));
    }

    // ===== STOCK OPERATIONS =====

    @PostMapping("/api/v1/branches/{branchId}/inventory/stock-in")
    @PreAuthorize("hasAnyRole('INVENTORY_MANAGER', 'MANAGER', 'OWNER', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<Void>> stockIn(
            @PathVariable UUID branchId, @RequestBody Map<String, Object> body,
            @AuthenticationPrincipal User user) {
        inventoryService.stockIn(
                branchId,
                UUID.fromString((String) body.get("ingredientId")),
                new BigDecimal(body.get("quantity").toString()),
                (String) body.get("unit"),
                body.get("unitCost") != null ? new BigDecimal(body.get("unitCost").toString()) : null,
                (String) body.get("notes"),
                "MANUAL", null, user
        );
        return ResponseEntity.ok(ApiResponse.success(null, "Stock updated"));
    }

    @PostMapping("/api/v1/branches/{branchId}/inventory/stock-out")
    @PreAuthorize("hasAnyRole('INVENTORY_MANAGER', 'MANAGER', 'OWNER', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<Void>> stockOut(
            @PathVariable UUID branchId, @RequestBody Map<String, Object> body,
            @AuthenticationPrincipal User user) {
        inventoryService.stockOut(
                branchId,
                UUID.fromString((String) body.get("ingredientId")),
                new BigDecimal(body.get("quantity").toString()),
                (String) body.get("unit"),
                (String) body.get("notes"),
                "MANUAL", null, user, false
        );
        return ResponseEntity.ok(ApiResponse.success(null, "Stock updated"));
    }

    @PostMapping("/api/v1/branches/{branchId}/inventory/wastage")
    @PreAuthorize("hasAnyRole('INVENTORY_MANAGER', 'MANAGER', 'OWNER', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<Void>> recordWastage(
            @PathVariable UUID branchId, @RequestBody Map<String, Object> body,
            @AuthenticationPrincipal User user) {
        inventoryService.recordWastage(
                branchId,
                UUID.fromString((String) body.get("ingredientId")),
                new BigDecimal(body.get("quantity").toString()),
                (String) body.get("unit"),
                (String) body.get("reason"),
                user
        );
        return ResponseEntity.ok(ApiResponse.success(null, "Wastage recorded"));
    }

    @GetMapping("/api/v1/branches/{branchId}/inventory/transactions")
    public ResponseEntity<ApiResponse<List<?>>> getTransactions(
            @PathVariable UUID branchId,
            @RequestParam(required = false) String type) {
        if (type != null) {
            return ResponseEntity.ok(ApiResponse.success(inventoryService.getTransactionsByType(branchId, type)));
        }
        return ResponseEntity.ok(ApiResponse.success(inventoryService.getTransactions(branchId)));
    }

    @GetMapping("/api/v1/branches/{branchId}/inventory/summary")
    public ResponseEntity<ApiResponse<InventoryService.InventorySummaryDto>> getSummary(@PathVariable UUID branchId) {
        return ResponseEntity.ok(ApiResponse.success(inventoryService.getSummary(branchId)));
    }

    // Ingredient categories stub
    @GetMapping("/api/v1/branches/{branchId}/ingredients/categories")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getCategories(@PathVariable UUID branchId) {
        // Return empty list — full implementation in separate IngredientCategoryController
        return ResponseEntity.ok(ApiResponse.success(List.of()));
    }
}
