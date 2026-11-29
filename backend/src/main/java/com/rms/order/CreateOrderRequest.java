package com.rms.order;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Data
public class CreateOrderRequest {
    @NotBlank
    private String orderType;

    private UUID tableId;
    private UUID customerId;
    private String specialInstructions;
    private BigDecimal discountAmount;
    private String discountType;

    @NotEmpty
    private List<OrderItemLine> items;

    @Data
    public static class OrderItemLine {
        private UUID menuItemId;
        private UUID variantId;
        private int quantity;
        private BigDecimal unitPrice;
        private String specialInstructions;
    }
}
