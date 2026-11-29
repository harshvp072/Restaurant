package com.rms.kitchen;

import com.rms.common.exception.RmsException;
import com.rms.common.response.ApiResponse;
import com.rms.order.Order;
import com.rms.order.OrderItem;
import com.rms.order.OrderRepository;
import com.rms.order.OrderStatus;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/branches/{branchId}/kitchen")
@RequiredArgsConstructor
@Tag(name = "Kitchen")
public class KitchenController {

    private final OrderRepository orderRepository;

    @GetMapping("/queue")
    public ResponseEntity<ApiResponse<List<Order>>> getKitchenQueue(@PathVariable UUID branchId) {
        List<Order> activeOrders = orderRepository.findActiveByBranchId(branchId)
                .stream()
                .filter(o -> o.getStatus() == OrderStatus.PENDING
                        || o.getStatus() == OrderStatus.CONFIRMED
                        || o.getStatus() == OrderStatus.PREPARING
                        || o.getStatus() == OrderStatus.READY)
                .toList();
        return ResponseEntity.ok(ApiResponse.success(activeOrders));
    }

    @PutMapping("/order-items/{itemId}/status")
    public ResponseEntity<ApiResponse<OrderItem>> updateItemStatus(
            @PathVariable UUID branchId,
            @PathVariable UUID itemId,
            @RequestBody Map<String, String> body) {

        // Find the order item across all active orders for this branch
        List<Order> orders = orderRepository.findActiveByBranchId(branchId);
        OrderItem targetItem = orders.stream()
                .flatMap(o -> o.getItems().stream())
                .filter(item -> item.getId().equals(itemId))
                .findFirst()
                .orElseThrow(() -> RmsException.notFound("Order item", itemId));

        targetItem.setStatus(body.get("status"));

        // Update parent order status based on item statuses
        Order parentOrder = orders.stream()
                .filter(o -> o.getItems().stream().anyMatch(i -> i.getId().equals(itemId)))
                .findFirst()
                .orElse(null);

        if (parentOrder != null) {
            boolean allReady = parentOrder.getItems().stream()
                    .allMatch(i -> "READY".equals(i.getStatus()));
            boolean anyPreparing = parentOrder.getItems().stream()
                    .anyMatch(i -> "PREPARING".equals(i.getStatus()));

            if (allReady) {
                parentOrder.setStatus(OrderStatus.READY);
            } else if (anyPreparing || "PREPARING".equals(body.get("status"))) {
                parentOrder.setStatus(OrderStatus.PREPARING);
            }
            orderRepository.save(parentOrder);
        }

        return ResponseEntity.ok(ApiResponse.success(targetItem, "Status updated"));
    }
}
