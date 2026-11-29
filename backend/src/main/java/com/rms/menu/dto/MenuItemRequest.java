package com.rms.menu.dto;

import jakarta.validation.constraints.*;
import lombok.Data;

import java.math.BigDecimal;
import java.util.UUID;

@Data
public class MenuItemRequest {
    @NotBlank
    private String name;
    private String description;
    private String imageUrl;

    @NotNull @DecimalMin("0")
    private BigDecimal basePrice;

    @DecimalMin("0") @DecimalMax("100")
    private BigDecimal gstRate = new BigDecimal("5.00");

    private String foodType = "VEG";
    private UUID categoryId;
    private Integer prepTimeMin;
    private boolean isAvailable = true;
    private boolean isFeatured = false;
    private int sortOrder = 0;
}
