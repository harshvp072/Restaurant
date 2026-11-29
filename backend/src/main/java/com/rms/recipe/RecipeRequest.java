package com.rms.recipe;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Data
public class RecipeRequest {
    @NotBlank
    private String name;
    private String category;
    private BigDecimal servingSize;
    private String servingUnit;
    private Integer prepTimeMin;
    private Integer cookTimeMin;
    private String instructions;
    private String notes;
    private UUID menuItemId;
    private List<IngredientLine> ingredients;

    @Data
    public static class IngredientLine {
        private UUID ingredientId;
        private BigDecimal quantity;
        private String unit;
    }
}
