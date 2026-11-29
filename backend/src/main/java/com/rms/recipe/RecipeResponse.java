package com.rms.recipe;

import lombok.AllArgsConstructor;
import lombok.Data;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Data
@AllArgsConstructor
public class RecipeResponse {
    private UUID id;
    private String name;
    private String category;
    private BigDecimal servingSize;
    private String servingUnit;
    private Integer prepTimeMin;
    private Integer cookTimeMin;
    private String instructions;
    private String notes;
    private boolean isActive;
    private UUID menuItemId;
    private String menuItemName;
    private UUID branchId;
    private List<IngredientDto> ingredients;
    private Instant createdAt;
    private Instant updatedAt;

    @Data
    @AllArgsConstructor
    public static class IngredientDto {
        private UUID id;
        private String ingredientId;
        private String ingredientName;
        private BigDecimal quantity;
        private String unit;
        private BigDecimal costContribution;
    }
}
