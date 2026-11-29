package com.rms.order;

import com.rms.auth.User;
import com.rms.common.response.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/branches/{branchId}/orders")
@RequiredArgsConstructor
@Tag(name = "Orders")
public class OrderController {

    private final OrderService orderService;

    @GetMapping
    public ResponseEntity<ApiResponse<List<OrderService.OrderSummaryDto>>> getOrders(
            @PathVariable UUID branchId, @RequestParam(required = false) String status) {
        return ResponseEntity.ok(ApiResponse.success(orderService.getOrders(branchId, status)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<OrderService.OrderSummaryDto>> create(
            @PathVariable UUID branchId,
            @Valid @RequestBody CreateOrderRequest request,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success(orderService.createOrder(branchId, request, user), "Order created"));
    }

    @GetMapping("/{orderId}")
    public ResponseEntity<ApiResponse<OrderService.OrderDetailDto>> getOrder(
            @PathVariable UUID branchId, @PathVariable UUID orderId) {
        return ResponseEntity.ok(ApiResponse.success(orderService.getOrderDetail(branchId, orderId)));
    }

    @PutMapping("/{orderId}/status")
    public ResponseEntity<ApiResponse<OrderService.OrderSummaryDto>> updateStatus(
            @PathVariable UUID branchId, @PathVariable UUID orderId,
            @RequestBody Map<String, String> body) {
        return ResponseEntity.ok(ApiResponse.success(
                orderService.updateStatus(branchId, orderId, body.get("status"))));
    }

    @PostMapping("/{orderId}/confirm")
    public ResponseEntity<ApiResponse<OrderService.OrderSummaryDto>> confirm(
            @PathVariable UUID branchId, @PathVariable UUID orderId,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.success(
                orderService.confirmOrder(branchId, orderId, user), "Order confirmed"));
    }

    @PostMapping("/{orderId}/cancel")
    public ResponseEntity<ApiResponse<OrderService.OrderSummaryDto>> cancel(
            @PathVariable UUID branchId, @PathVariable UUID orderId,
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal User user) {
        return ResponseEntity.ok(ApiResponse.success(
                orderService.cancelOrder(branchId, orderId, body.getOrDefault("reason", ""), user)));
    }

    @PostMapping("/{orderId}/payments")
    public ResponseEntity<ApiResponse<Void>> recordPayment(
            @PathVariable UUID branchId, @PathVariable UUID orderId,
            @RequestBody Map<String, Object> body) {
        BigDecimal amount = new BigDecimal(body.get("amount").toString());
        String method = (String) body.get("method");
        orderService.recordPayment(branchId, orderId, amount, method);
        return ResponseEntity.ok(ApiResponse.success(null, "Payment recorded"));
    }
}
