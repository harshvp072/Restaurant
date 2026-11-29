package com.rms.menu;

import com.rms.common.response.ApiResponse;
import com.rms.menu.dto.MenuItemRequest;
import com.rms.menu.dto.MenuItemResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/branches/{branchId}/menu")
@RequiredArgsConstructor
@Tag(name = "Menu")
public class MenuController {

    private final MenuService menuService;

    // ========== CATEGORIES ==========

    @GetMapping("/categories")
    @Operation(summary = "List menu categories")
    public ResponseEntity<ApiResponse<List<MenuCategory>>> getCategories(@PathVariable UUID branchId) {
        return ResponseEntity.ok(ApiResponse.success(menuService.getCategories(branchId)));
    }

    @PostMapping("/categories")
    @PreAuthorize("hasAnyRole('MANAGER', 'OWNER', 'SUPER_ADMIN')")
    @Operation(summary = "Create category")
    public ResponseEntity<ApiResponse<MenuCategory>> createCategory(
            @PathVariable UUID branchId, @RequestBody Map<String, Object> body) {
        String name = (String) body.get("name");
        String description = (String) body.getOrDefault("description", null);
        int sortOrder = body.containsKey("sortOrder") ? Integer.parseInt(body.get("sortOrder").toString()) : 0;
        MenuCategory cat = menuService.createCategory(branchId, name, description, sortOrder);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.success(cat, "Category created"));
    }

    @PutMapping("/categories/{categoryId}")
    @PreAuthorize("hasAnyRole('MANAGER', 'OWNER', 'SUPER_ADMIN')")
    @Operation(summary = "Update category")
    public ResponseEntity<ApiResponse<MenuCategory>> updateCategory(
            @PathVariable UUID branchId, @PathVariable UUID categoryId,
            @RequestBody Map<String, Object> body) {
        String name = (String) body.get("name");
        String description = (String) body.getOrDefault("description", null);
        int sortOrder = body.containsKey("sortOrder") ? Integer.parseInt(body.get("sortOrder").toString()) : 0;
        boolean isActive = body.containsKey("isActive") ? Boolean.parseBoolean(body.get("isActive").toString()) : true;
        MenuCategory cat = menuService.updateCategory(branchId, categoryId, name, description, sortOrder, isActive);
        return ResponseEntity.ok(ApiResponse.success(cat, "Category updated"));
    }

    @DeleteMapping("/categories/{categoryId}")
    @PreAuthorize("hasAnyRole('MANAGER', 'OWNER', 'SUPER_ADMIN')")
    @Operation(summary = "Delete category")
    public ResponseEntity<ApiResponse<Void>> deleteCategory(
            @PathVariable UUID branchId, @PathVariable UUID categoryId) {
        menuService.deleteCategory(branchId, categoryId);
        return ResponseEntity.ok(ApiResponse.success(null, "Category deleted"));
    }

    // ========== ITEMS ==========

    @GetMapping("/items")
    @Operation(summary = "List menu items")
    public ResponseEntity<ApiResponse<List<MenuItemResponse>>> getItems(
            @PathVariable UUID branchId,
            @RequestParam(required = false) Boolean isAvailable) {
        return ResponseEntity.ok(ApiResponse.success(menuService.getItems(branchId, isAvailable)));
    }

    @PostMapping("/items")
    @PreAuthorize("hasAnyRole('MANAGER', 'OWNER', 'SUPER_ADMIN')")
    @Operation(summary = "Create menu item")
    public ResponseEntity<ApiResponse<MenuItemResponse>> createItem(
            @PathVariable UUID branchId,
            @Valid @RequestBody MenuItemRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(menuService.createItem(branchId, request), "Item created"));
    }

    @GetMapping("/items/{itemId}")
    @Operation(summary = "Get menu item")
    public ResponseEntity<ApiResponse<MenuItemResponse>> getItem(
            @PathVariable UUID branchId, @PathVariable UUID itemId) {
        return ResponseEntity.ok(ApiResponse.success(
                menuService.getItems(branchId, null).stream()
                        .filter(i -> i.getId().equals(itemId)).findFirst()
                        .orElseThrow(() -> com.rms.common.exception.RmsException.notFound("Menu item", itemId))
        ));
    }

    @PutMapping("/items/{itemId}")
    @PreAuthorize("hasAnyRole('MANAGER', 'OWNER', 'SUPER_ADMIN')")
    @Operation(summary = "Update menu item")
    public ResponseEntity<ApiResponse<MenuItemResponse>> updateItem(
            @PathVariable UUID branchId, @PathVariable UUID itemId,
            @Valid @RequestBody MenuItemRequest request) {
        return ResponseEntity.ok(ApiResponse.success(menuService.updateItem(branchId, itemId, request), "Item updated"));
    }

    @DeleteMapping("/items/{itemId}")
    @PreAuthorize("hasAnyRole('MANAGER', 'OWNER', 'SUPER_ADMIN')")
    @Operation(summary = "Delete menu item")
    public ResponseEntity<ApiResponse<Void>> deleteItem(
            @PathVariable UUID branchId, @PathVariable UUID itemId) {
        menuService.deleteItem(branchId, itemId);
        return ResponseEntity.ok(ApiResponse.success(null, "Item deleted"));
    }

    @PatchMapping("/items/{itemId}")
    @PreAuthorize("hasAnyRole('MANAGER', 'OWNER', 'SUPER_ADMIN')")
    @Operation(summary = "Patch menu item (e.g. toggle availability)")
    public ResponseEntity<ApiResponse<MenuItemResponse>> patchItem(
            @PathVariable UUID branchId, @PathVariable UUID itemId,
            @RequestBody Map<String, Object> body) {
        // Load existing, apply patch fields, save
        var existing = menuService.getItems(branchId, null).stream()
                .filter(i -> i.getId().equals(itemId)).findFirst()
                .orElseThrow(() -> com.rms.common.exception.RmsException.notFound("Menu item", itemId));

        MenuItemRequest req = new MenuItemRequest();
        req.setName(existing.getName());
        req.setBasePrice(existing.getBasePrice());
        req.setGstRate(existing.getGstRate());
        req.setFoodType(existing.getFoodType());
        req.setAvailable(body.containsKey("isAvailable") ? Boolean.parseBoolean(body.get("isAvailable").toString()) : existing.isAvailable());
        req.setFeatured(existing.isFeatured());
        req.setSortOrder(existing.getSortOrder());
        req.setCategoryId(existing.getCategoryId());

        return ResponseEntity.ok(ApiResponse.success(menuService.updateItem(branchId, itemId, req)));
    }
}
