package com.rms.recipe;

import com.rms.common.exception.RmsException;
import com.rms.common.util.UnitConverter;
import com.rms.inventory.Ingredient;
import com.rms.inventory.IngredientRepository;
import com.rms.menu.MenuItem;
import com.rms.menu.MenuItemRepository;
import com.rms.restaurant.RestaurantBranch;
import com.rms.restaurant.RestaurantBranchRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

@Service
@RequiredArgsConstructor
public class RecipeService {
    private static final Logger log = LoggerFactory.getLogger(RecipeService.class);

    private final RecipeRepository recipeRepository;
    private final IngredientRepository ingredientRepository;
    private final MenuItemRepository menuItemRepository;
    private final RestaurantBranchRepository branchRepository;

    public List<RecipeResponse> getAllRecipes(UUID branchId) {
        return recipeRepository.findAllByBranchId(branchId)
                .stream().map(r -> toResponse(r, false)).toList();
    }

    public RecipeResponse getRecipe(UUID branchId, UUID recipeId) {
        Recipe recipe = findRecipeInBranch(branchId, recipeId);
        return toResponse(recipe, false);
    }

    public RecipeCostDto calculateCost(UUID branchId, UUID recipeId) {
        Recipe recipe = findRecipeInBranch(branchId, recipeId);
        return computeCost(recipe);
    }

    public List<RecipeCostDto> getCostingSummary(UUID branchId) {
        return recipeRepository.findAllByBranchId(branchId)
                .stream().map(this::computeCost).toList();
    }

    @Transactional
    public RecipeResponse createRecipe(UUID branchId, RecipeRequest request) {
        RestaurantBranch branch = branchRepository.findActiveById(branchId)
                .orElseThrow(() -> RmsException.notFound("Branch", branchId));

        MenuItem menuItem = null;
        if (request.getMenuItemId() != null) {
            menuItem = menuItemRepository.findActiveById(request.getMenuItemId())
                    .orElseThrow(() -> RmsException.notFound("Menu item", request.getMenuItemId()));
        }

        Recipe recipe = Recipe.builder()
                .branch(branch)
                .menuItem(menuItem)
                .name(request.getName())
                .category(request.getCategory())
                .servingSize(request.getServingSize() != null ? request.getServingSize() : BigDecimal.ONE)
                .servingUnit(request.getServingUnit() != null ? request.getServingUnit() : "plate")
                .prepTimeMin(request.getPrepTimeMin())
                .cookTimeMin(request.getCookTimeMin())
                .instructions(request.getInstructions())
                .notes(request.getNotes())
                .build();

        recipe = recipeRepository.save(recipe);
        addIngredientsToRecipe(recipe, request.getIngredients());
        return toResponse(recipeRepository.save(recipe), false);
    }

    @Transactional
    public RecipeResponse updateRecipe(UUID branchId, UUID recipeId, RecipeRequest request) {
        Recipe recipe = findRecipeInBranch(branchId, recipeId);

        MenuItem menuItem = null;
        if (request.getMenuItemId() != null) {
            menuItem = menuItemRepository.findActiveById(request.getMenuItemId())
                    .orElseThrow(() -> RmsException.notFound("Menu item", request.getMenuItemId()));
        }

        recipe.setMenuItem(menuItem);
        recipe.setName(request.getName());
        recipe.setCategory(request.getCategory());
        recipe.setServingSize(request.getServingSize() != null ? request.getServingSize() : BigDecimal.ONE);
        recipe.setServingUnit(request.getServingUnit() != null ? request.getServingUnit() : "plate");
        recipe.setPrepTimeMin(request.getPrepTimeMin());
        recipe.setCookTimeMin(request.getCookTimeMin());
        recipe.setInstructions(request.getInstructions());
        recipe.setNotes(request.getNotes());

        recipe.getIngredients().clear();
        addIngredientsToRecipe(recipe, request.getIngredients());
        return toResponse(recipeRepository.save(recipe), false);
    }

    @Transactional
    public void deleteRecipe(UUID branchId, UUID recipeId) {
        Recipe recipe = findRecipeInBranch(branchId, recipeId);
        recipe.softDelete();
        recipeRepository.save(recipe);
    }

    @Transactional
    public RecipeResponse duplicateRecipe(UUID branchId, UUID recipeId) {
        Recipe original = findRecipeInBranch(branchId, recipeId);
        Recipe copy = Recipe.builder()
                .branch(original.getBranch())
                .menuItem(null)  // duplicates start unlinked
                .name(original.getName() + " (Copy)")
                .category(original.getCategory())
                .servingSize(original.getServingSize())
                .servingUnit(original.getServingUnit())
                .prepTimeMin(original.getPrepTimeMin())
                .cookTimeMin(original.getCookTimeMin())
                .instructions(original.getInstructions())
                .build();
        copy = recipeRepository.save(copy);

        for (RecipeIngredient ri : original.getIngredients()) {
            RecipeIngredient newRi = RecipeIngredient.builder()
                    .recipe(copy)
                    .ingredient(ri.getIngredient())
                    .quantity(ri.getQuantity())
                    .unit(ri.getUnit())
                    .build();
            copy.getIngredients().add(newRi);
        }
        return toResponse(recipeRepository.save(copy), false);
    }

    // ===========================
    // Cost Calculation (Core Logic)
    // ===========================

    /**
     * Calculate recipe cost from current ingredient average purchase costs.
     *
     * Example:
     *   Ingredient: Paneer, avgPurchaseCost = â‚¹400/kg (base unit)
     *   Recipe uses 200g â†’ convert to kg â†’ 0.200 kg
     *   Cost contribution = 0.200 Ã— 400 = â‚¹80
     */
    public RecipeCostDto computeCost(Recipe recipe) {
        BigDecimal totalCost = BigDecimal.ZERO;
        List<IngredientCostLineDto> lines = new ArrayList<>();

        for (RecipeIngredient ri : recipe.getIngredients()) {
            Ingredient ingredient = ri.getIngredient();
            try {
                BigDecimal qtyInBase = UnitConverter.convert(ri.getQuantity(), ri.getUnit(), ingredient.getBaseUnit());
                BigDecimal costContribution = ingredient.getAvgPurchaseCost().multiply(qtyInBase);
                totalCost = totalCost.add(costContribution);

                lines.add(new IngredientCostLineDto(
                        ingredient.getId(), ingredient.getName(),
                        ri.getQuantity(), ri.getUnit(), qtyInBase,
                        ingredient.getBaseUnit(), ingredient.getAvgPurchaseCost(),
                        costContribution.setScale(4, RoundingMode.HALF_UP)
                ));
            } catch (Exception e) {
                log.warn("Cannot calculate cost for ingredient {} in recipe {}: {}",
                        ingredient.getName(), recipe.getName(), e.getMessage());
                lines.add(new IngredientCostLineDto(
                        ingredient.getId(), ingredient.getName(),
                        ri.getQuantity(), ri.getUnit(), null, ingredient.getBaseUnit(),
                        ingredient.getAvgPurchaseCost(), null
                ));
            }
        }

        BigDecimal costPerServing = recipe.getServingSize().compareTo(BigDecimal.ZERO) > 0
                ? totalCost.divide(recipe.getServingSize(), 4, RoundingMode.HALF_UP)
                : totalCost;

        BigDecimal sellingPrice = recipe.getMenuItem() != null ? recipe.getMenuItem().getBasePrice() : null;
        BigDecimal grossProfit = sellingPrice != null ? sellingPrice.subtract(costPerServing) : null;
        BigDecimal foodCostPct = sellingPrice != null && sellingPrice.compareTo(BigDecimal.ZERO) > 0
                ? costPerServing.divide(sellingPrice, 6, RoundingMode.HALF_UP).multiply(BigDecimal.valueOf(100)).setScale(2, RoundingMode.HALF_UP)
                : null;

        return new RecipeCostDto(
                recipe.getId(), recipe.getName(),
                recipe.getMenuItem() != null ? recipe.getMenuItem().getId() : null,
                recipe.getMenuItem() != null ? recipe.getMenuItem().getName() : null,
                totalCost.setScale(4, RoundingMode.HALF_UP),
                costPerServing.setScale(4, RoundingMode.HALF_UP),
                sellingPrice, grossProfit, foodCostPct, lines
        );
    }

    /**
     * Scale recipe ingredients for order quantity and return deduction map.
     * Used by OrderService to deduct inventory on order confirmation.
     *
     * @param menuItemId the ordered menu item
     * @param orderQuantity number of portions ordered
     * @return map of ingredientId â†’ quantity to deduct (in base unit of each ingredient)
     */
    public Optional<Map<UUID, DeductionEntry>> buildDeductionMap(UUID menuItemId, int orderQuantity) {
        return recipeRepository.findActiveByMenuItemId(menuItemId).map(recipe -> {
            Map<UUID, DeductionEntry> deductions = new LinkedHashMap<>();
            for (RecipeIngredient ri : recipe.getIngredients()) {
                Ingredient ingredient = ri.getIngredient();
                try {
                    BigDecimal qtyPerPortion = UnitConverter.convert(ri.getQuantity(), ri.getUnit(), ingredient.getBaseUnit());
                    BigDecimal totalQty = qtyPerPortion.multiply(BigDecimal.valueOf(orderQuantity));
                    deductions.put(ingredient.getId(), new DeductionEntry(ingredient, totalQty, ingredient.getBaseUnit()));
                } catch (Exception e) {
                    log.warn("Unit conversion failed for ingredient {} in recipe deduction: {}", ingredient.getName(), e.getMessage());
                }
            }
            return deductions;
        });
    }

    // ===========================
    // Helpers
    // ===========================

    private Recipe findRecipeInBranch(UUID branchId, UUID recipeId) {
        return recipeRepository.findActiveById(recipeId)
                .filter(r -> r.getBranch().getId().equals(branchId))
                .orElseThrow(() -> RmsException.notFound("Recipe", recipeId));
    }

    private void addIngredientsToRecipe(Recipe recipe, List<RecipeRequest.IngredientLine> lines) {
        if (lines == null) return;
        for (RecipeRequest.IngredientLine line : lines) {
            Ingredient ingredient = ingredientRepository.findActiveById(line.getIngredientId())
                    .orElseThrow(() -> RmsException.notFound("Ingredient", line.getIngredientId()));
            RecipeIngredient ri = RecipeIngredient.builder()
                    .recipe(recipe)
                    .ingredient(ingredient)
                    .quantity(line.getQuantity())
                    .unit(line.getUnit())
                    .build();
            recipe.getIngredients().add(ri);
        }
    }

    private RecipeResponse toResponse(Recipe recipe, boolean withCost) {
        List<RecipeResponse.IngredientDto> ingredientDtos = recipe.getIngredients().stream()
                .map(ri -> new RecipeResponse.IngredientDto(
                        ri.getId(), ri.getIngredient().getId().toString(),
                        ri.getIngredient().getName(), ri.getQuantity(), ri.getUnit(), null))
                .collect(java.util.stream.Collectors.toList());

        return new RecipeResponse(
                recipe.getId(), recipe.getName(), recipe.getCategory(),
                recipe.getServingSize(), recipe.getServingUnit(),
                recipe.getPrepTimeMin(), recipe.getCookTimeMin(),
                recipe.getInstructions(), recipe.getNotes(), recipe.isActive(),
                recipe.getMenuItem() != null ? recipe.getMenuItem().getId() : null,
                recipe.getMenuItem() != null ? recipe.getMenuItem().getName() : null,
                recipe.getBranch().getId(), ingredientDtos,
                recipe.getCreatedAt(), recipe.getUpdatedAt()
        );
    }

    // ===========================
    // DTOs (records)
    // ===========================

    public record RecipeCostDto(
            UUID id, String name, UUID menuItemId, String menuItemName,
            BigDecimal totalCost, BigDecimal costPerServing,
            BigDecimal sellingPrice, BigDecimal grossProfit, BigDecimal foodCostPct,
            List<IngredientCostLineDto> ingredients
    ) {}

    public record IngredientCostLineDto(
            UUID ingredientId, String ingredientName,
            BigDecimal quantity, String unit,
            BigDecimal quantityInBase, String baseUnit,
            BigDecimal unitCost, BigDecimal costContribution
    ) {}

    public record DeductionEntry(Ingredient ingredient, BigDecimal quantity, String unit) {}
}

