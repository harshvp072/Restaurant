package com.rms.inventory;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.rms.common.audit.BaseEntity;
import com.rms.restaurant.RestaurantBranch;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.util.UUID;

@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
@Entity
@Table(name = "ingredients")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Ingredient extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "branch_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler", "ingredients", "orders"})
    private RestaurantBranch branch;

    @Column(name = "category_id")
    private UUID categoryId;

    @Column(name = "supplier_id")
    private UUID supplierId;

    @Column(nullable = false, length = 255)
    private String name;

    @Column(name = "base_unit", nullable = false, length = 50)
    private String baseUnit;

    @Column(name = "current_stock", nullable = false, precision = 15, scale = 6)
    @Builder.Default
    private BigDecimal currentStock = BigDecimal.ZERO;

    @Column(name = "min_stock_level", nullable = false, precision = 15, scale = 6)
    @Builder.Default
    private BigDecimal minStockLevel = BigDecimal.ZERO;

    @Column(name = "max_stock_level", precision = 15, scale = 6)
    private BigDecimal maxStockLevel;

    @Column(name = "avg_purchase_cost", nullable = false, precision = 15, scale = 4)
    @Builder.Default
    private BigDecimal avgPurchaseCost = BigDecimal.ZERO;

    @Column(name = "latest_purchase_cost", nullable = false, precision = 15, scale = 4)
    @Builder.Default
    private BigDecimal latestPurchaseCost = BigDecimal.ZERO;

    @Column(name = "storage_location", length = 100)
    private String storageLocation;

    @Column(name = "is_active", nullable = false)
    @Builder.Default
    private boolean isActive = true;

    public boolean isLowStock() {
        return currentStock.compareTo(minStockLevel) <= 0;
    }
}
