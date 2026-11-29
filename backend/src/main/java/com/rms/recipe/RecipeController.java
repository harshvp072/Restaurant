package com.rms.recipe;

import com.rms.common.response.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/branches/{branchId}/recipes")
@RequiredArgsConstructor
@Tag(name = "Recipes")
public class RecipeController {

    private final RecipeService recipeService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<RecipeResponse>>> getAll(@PathVariable UUID branchId) {
        return ResponseEntity.ok(ApiResponse.success(recipeService.getAllRecipes(branchId)));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('MANAGER', 'OWNER', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<RecipeResponse>> create(
            @PathVariable UUID branchId, @Valid @RequestBody RecipeRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(recipeService.createRecipe(branchId, request), "Recipe created"));
    }

    @GetMapping("/{recipeId}")
    public ResponseEntity<ApiResponse<RecipeResponse>> get(
            @PathVariable UUID branchId, @PathVariable UUID recipeId) {
        return ResponseEntity.ok(ApiResponse.success(recipeService.getRecipe(branchId, recipeId)));
    }

    @PutMapping("/{recipeId}")
    @PreAuthorize("hasAnyRole('MANAGER', 'OWNER', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<RecipeResponse>> update(
            @PathVariable UUID branchId, @PathVariable UUID recipeId,
            @Valid @RequestBody RecipeRequest request) {
        return ResponseEntity.ok(ApiResponse.success(recipeService.updateRecipe(branchId, recipeId, request), "Updated"));
    }

    @DeleteMapping("/{recipeId}")
    @PreAuthorize("hasAnyRole('OWNER', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<Void>> delete(
            @PathVariable UUID branchId, @PathVariable UUID recipeId) {
        recipeService.deleteRecipe(branchId, recipeId);
        return ResponseEntity.ok(ApiResponse.success(null, "Deleted"));
    }

    @PostMapping("/{recipeId}/duplicate")
    @PreAuthorize("hasAnyRole('MANAGER', 'OWNER', 'SUPER_ADMIN')")
    public ResponseEntity<ApiResponse<RecipeResponse>> duplicate(
            @PathVariable UUID branchId, @PathVariable UUID recipeId) {
        return ResponseEntity.ok(ApiResponse.success(recipeService.duplicateRecipe(branchId, recipeId), "Duplicated"));
    }

    @GetMapping("/{recipeId}/cost")
    public ResponseEntity<ApiResponse<RecipeService.RecipeCostDto>> getCost(
            @PathVariable UUID branchId, @PathVariable UUID recipeId) {
        return ResponseEntity.ok(ApiResponse.success(recipeService.calculateCost(branchId, recipeId)));
    }

    @GetMapping("/costing-summary")
    public ResponseEntity<ApiResponse<List<RecipeService.RecipeCostDto>>> getCostingSummary(
            @PathVariable UUID branchId) {
        return ResponseEntity.ok(ApiResponse.success(recipeService.getCostingSummary(branchId)));
    }
}
