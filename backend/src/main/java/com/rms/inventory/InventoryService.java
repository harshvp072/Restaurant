package com.rms.inventory;

import com.rms.auth.User;
import com.rms.common.exception.RmsException;
import com.rms.common.util.UnitConverter;
import com.rms.restaurant.RestaurantBranch;
import com.rms.restaurant.RestaurantBranchRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.UUID;

@Service
public class InventoryService {

    private static final Logger log = LoggerFactory.getLogger(InventoryService.class);

    private final IngredientRepository ingredientRepository;
    private final InventoryTransactionRepository transactionRepository;
    private final RestaurantBranchRepository branchRepository;

    public InventoryService(IngredientRepository ingredientRepository,
                             InventoryTransactionRepository transactionRepository,
                             RestaurantBranchRepository branchRepository) {
        this.ingredientRepository = ingredientRepository;
        this.transactionRepository = transactionRepository;
        this.branchRepository = branchRepository;
    }

    public List<Ingredient> getIngredients(UUID branchId) {
        return ingredientRepository.findAllByBranchId(branchId);
    }

    public List<Ingredient> getLowStockIngredients(UUID branchId) {
        return ingredientRepository.findLowStockByBranchId(branchId);
    }

    public Ingredient getIngredient(UUID branchId, UUID ingredientId) {
        return ingredientRepository.findActiveById(ingredientId)
                .filter(i -> i.getBranch().getId().equals(branchId))
                .orElseThrow(() -> RmsException.notFound("Ingredient", ingredientId));
    }

    @Transactional
    public Ingredient createIngredient(UUID branchId, String name, String baseUnit,
                                       UUID categoryId, BigDecimal minStockLevel,
                                       BigDecimal maxStockLevel, BigDecimal latestPurchaseCost,
                                       String storageLocation) {
        RestaurantBranch branch = branchRepository.findActiveById(branchId)
                .orElseThrow(() -> RmsException.notFound("Branch", branchId));

        Ingredient ingredient = Ingredient.builder()
                .branch(branch)
                .name(name)
                .baseUnit(baseUnit)
                .categoryId(categoryId)
                .minStockLevel(minStockLevel != null ? minStockLevel : BigDecimal.ZERO)
                .maxStockLevel(maxStockLevel)
                .latestPurchaseCost(latestPurchaseCost != null ? latestPurchaseCost : BigDecimal.ZERO)
                .avgPurchaseCost(latestPurchaseCost != null ? latestPurchaseCost : BigDecimal.ZERO)
                .storageLocation(storageLocation)
                .build();

        return ingredientRepository.save(ingredient);
    }

    @Transactional
    public Ingredient updateIngredient(UUID branchId, UUID ingredientId, String name, String baseUnit,
                                       UUID categoryId, BigDecimal minStockLevel, BigDecimal maxStockLevel,
                                       BigDecimal latestPurchaseCost, String storageLocation) {
        Ingredient ingredient = getIngredient(branchId, ingredientId);
        ingredient.setName(name);
        ingredient.setBaseUnit(baseUnit);
        ingredient.setCategoryId(categoryId);
        ingredient.setMinStockLevel(minStockLevel != null ? minStockLevel : BigDecimal.ZERO);
        ingredient.setMaxStockLevel(maxStockLevel);
        ingredient.setLatestPurchaseCost(latestPurchaseCost != null ? latestPurchaseCost : BigDecimal.ZERO);
        ingredient.setStorageLocation(storageLocation);
        return ingredientRepository.save(ingredient);
    }

    @Transactional
    public void deleteIngredient(UUID branchId, UUID ingredientId) {
        Ingredient ingredient = getIngredient(branchId, ingredientId);
        ingredient.softDelete();
        ingredientRepository.save(ingredient);
    }

    /**
     * Record a stock-in transaction and update ingredient stock using weighted average cost.
     */
    @Transactional
    public void stockIn(UUID branchId, UUID ingredientId, BigDecimal quantity, String unit,
                       BigDecimal unitCost, String notes, String referenceType, UUID referenceId,
                       User performedBy) {
        Ingredient ingredient = getIngredient(branchId, ingredientId);
        RestaurantBranch branch = ingredient.getBranch();

        // Convert quantity to base unit
        BigDecimal qtyInBase = UnitConverter.convert(quantity, unit, ingredient.getBaseUnit());

        // Update weighted average cost
        if (unitCost != null && unitCost.compareTo(BigDecimal.ZERO) > 0) {
            BigDecimal costInBaseUnit = unitCost.multiply(
                    UnitConverter.convert(BigDecimal.ONE, unit, ingredient.getBaseUnit()));
            BigDecimal totalExistingValue = ingredient.getAvgPurchaseCost().multiply(ingredient.getCurrentStock());
            BigDecimal newValue = costInBaseUnit.multiply(qtyInBase);
            BigDecimal totalQty = ingredient.getCurrentStock().add(qtyInBase);

            if (totalQty.compareTo(BigDecimal.ZERO) > 0) {
                ingredient.setAvgPurchaseCost(totalExistingValue.add(newValue).divide(totalQty, 4, RoundingMode.HALF_UP));
            }
            ingredient.setLatestPurchaseCost(costInBaseUnit);
        }

        ingredient.setCurrentStock(ingredient.getCurrentStock().add(qtyInBase));
        ingredientRepository.save(ingredient);

        InventoryTransaction tx = InventoryTransaction.builder()
                .branch(branch)
                .ingredient(ingredient)
                .transactionType("STOCK_IN")
                .quantity(qtyInBase)
                .unit(ingredient.getBaseUnit())
                .unitCost(ingredient.getLatestPurchaseCost())
                .referenceType(referenceType)
                .referenceId(referenceId)
                .notes(notes)
                .performedBy(performedBy)
                .build();
        transactionRepository.save(tx);

        log.info("Stock-in: {} +{} {} (branch {})", ingredient.getName(), qtyInBase, ingredient.getBaseUnit(), branchId);
    }

    /**
     * Deduct stock. Throws if stock would go negative and allowNegative=false.
     */
    @Transactional
    public void stockOut(UUID branchId, UUID ingredientId, BigDecimal quantity, String unit,
                         String notes, String referenceType, UUID referenceId,
                         User performedBy, boolean allowNegative) {
        Ingredient ingredient = getIngredient(branchId, ingredientId);
        RestaurantBranch branch = ingredient.getBranch();

        BigDecimal qtyInBase = UnitConverter.convert(quantity, unit, ingredient.getBaseUnit());

        if (!allowNegative && ingredient.getCurrentStock().compareTo(qtyInBase) < 0) {
            throw RmsException.insufficientStock(ingredient.getName(),
                    ingredient.getCurrentStock().doubleValue(), qtyInBase.doubleValue());
        }

        ingredient.setCurrentStock(ingredient.getCurrentStock().subtract(qtyInBase));
        ingredientRepository.save(ingredient);

        InventoryTransaction tx = InventoryTransaction.builder()
                .branch(branch)
                .ingredient(ingredient)
                .transactionType("STOCK_OUT")
                .quantity(qtyInBase.negate())   // stored as negative
                .unit(ingredient.getBaseUnit())
                .unitCost(ingredient.getAvgPurchaseCost())
                .referenceType(referenceType)
                .referenceId(referenceId)
                .notes(notes)
                .performedBy(performedBy)
                .build();
        transactionRepository.save(tx);

        log.info("Stock-out: {} -{} {} (branch {})", ingredient.getName(), qtyInBase, ingredient.getBaseUnit(), branchId);

        // Low-stock notification
        if (ingredient.isLowStock()) {
            log.warn("LOW STOCK ALERT: {} in branch {} (current: {} {})",
                    ingredient.getName(), branchId, ingredient.getCurrentStock(), ingredient.getBaseUnit());
        }
    }

    /**
     * Record wastage.
     */
    @Transactional
    public void recordWastage(UUID branchId, UUID ingredientId, BigDecimal quantity, String unit, String reason, User performedBy) {
        stockOut(branchId, ingredientId, quantity, unit, reason, "WASTAGE", null, performedBy, true);

        // Update the last transaction type to WASTAGE
        List<InventoryTransaction> txs = transactionRepository.findByIngredientId(ingredientId);
        if (!txs.isEmpty()) {
            InventoryTransaction last = txs.get(0);
            last.setTransactionType("WASTAGE");
            transactionRepository.save(last);
        }
    }

    public List<InventoryTransaction> getTransactions(UUID branchId) {
        return transactionRepository.findAllByBranchId(branchId);
    }

    public List<InventoryTransaction> getTransactionsByType(UUID branchId, String type) {
        return transactionRepository.findByBranchIdAndType(branchId, type);
    }

    public InventorySummaryDto getSummary(UUID branchId) {
        List<Ingredient> all = getIngredients(branchId);
        long total = all.size();
        long lowStock = all.stream().filter(Ingredient::isLowStock).count();
        long outOfStock = all.stream().filter(i -> i.getCurrentStock().compareTo(BigDecimal.ZERO) <= 0).count();
        BigDecimal totalValue = all.stream()
                .map(i -> i.getAvgPurchaseCost().multiply(i.getCurrentStock()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return new InventorySummaryDto(total, lowStock, outOfStock, totalValue, 0L);
    }

    public record InventorySummaryDto(long totalIngredients, long lowStockCount, long outOfStockCount,
                                       BigDecimal totalValue, long expiringCount) {}
}
