package com.rms.menu.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Data
@Builder
public class MenuItemResponse {
    private UUID id;
    private String name;
    private String description;
    private String imageUrl;
    private BigDecimal basePrice;
    private BigDecimal gstRate;
    private String foodType;
    private boolean isAvailable;
    private boolean isFeatured;
    private Integer prepTimeMin;
    private int sortOrder;
    private UUID categoryId;
    private String categoryName;
    private UUID branchId;
    private Instant createdAt;
    private Instant updatedAt;
}
