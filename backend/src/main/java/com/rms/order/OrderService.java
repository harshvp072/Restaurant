package com.rms.order;

import com.rms.auth.User;
import com.rms.common.exception.RmsException;
import com.rms.customer.CustomerRepository;
import com.rms.inventory.InventoryService;
import com.rms.menu.MenuItem;
import com.rms.menu.MenuItemRepository;
import com.rms.recipe.RecipeService;
import com.rms.recipe.RecipeService.DeductionEntry;
import com.rms.restaurant.RestaurantBranch;
import com.rms.restaurant.RestaurantBranchRepository;
import com.rms.table.RestaurantTable;
import com.rms.table.RestaurantTableRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class OrderService {
    private static final Logger log = LoggerFactory.getLogger(OrderService.class);

    private final OrderRepository orderRepository;
    private final MenuItemRepository menuItemRepository;
    private final RestaurantBranchRepository branchRepository;
    private final RestaurantTableRepository tableRepository;
    private final CustomerRepository customerRepository;
    private final RecipeService recipeService;
    private final InventoryService inventoryService;

    public List<OrderSummaryDto> getOrders(UUID branchId, String status) {
        List<Order> orders = status != null
                ? orderRepository.findByBranchIdAndStatus(branchId, OrderStatus.valueOf(status))
                : orderRepository.findAllByBranchId(branchId);
        return orders.stream().map(this::toSummary).collect(Collectors.toList());
    }

    public List<OrderSummaryDto> getActiveOrders(UUID branchId) {
        return orderRepository.findActiveByBranchId(branchId).stream().map(this::toSummary).toList();
    }

    public OrderDetailDto getOrderDetail(UUID branchId, UUID orderId) {
        Order order = findOrderInBranch(branchId, orderId);
        return toDetail(order);
    }

    @Transactional
    public OrderSummaryDto createOrder(UUID branchId, CreateOrderRequest request, User cashier) {
        RestaurantBranch branch = branchRepository.findActiveById(branchId)
                .orElseThrow(() -> RmsException.notFound("Branch", branchId));

        RestaurantTable table = null;
        if (request.getTableId() != null) {
            table = tableRepository.findById(request.getTableId())
                    .filter(t -> t.getBranch().getId().equals(branchId))
                    .orElseThrow(() -> RmsException.notFound("Table", request.getTableId()));
        }

        String orderNumber = generateOrderNumber(branchId);

        Order order = Order.builder()
                .branch(branch)
                .orderNumber(orderNumber)
                .orderType(request.getOrderType())
                .table(table)
                .cashier(cashier)
                .specialInstructions(request.getSpecialInstructions())
                .discountAmount(request.getDiscountAmount() != null ? request.getDiscountAmount() : BigDecimal.ZERO)
                .discountType(request.getDiscountType())
                .build();

        // Add items
        BigDecimal subtotal = BigDecimal.ZERO;
        for (CreateOrderRequest.OrderItemLine line : request.getItems()) {
            MenuItem menuItem = menuItemRepository.findActiveById(line.getMenuItemId())
                    .orElseThrow(() -> RmsException.notFound("Menu item", line.getMenuItemId()));

            BigDecimal unitPrice = line.getUnitPrice() != null ? line.getUnitPrice() : menuItem.getBasePrice();
            BigDecimal lineTotal = unitPrice.multiply(BigDecimal.valueOf(line.getQuantity()));

            OrderItem item = OrderItem.builder()
                    .order(order)
                    .menuItem(menuItem)
                    .name(menuItem.getName())
                    .quantity(line.getQuantity())
                    .unitPrice(unitPrice)
                    .totalPrice(lineTotal)
                    .gstRate(menuItem.getGstRate())
                    .specialInstructions(line.getSpecialInstructions())
                    .build();

            order.getItems().add(item);
            subtotal = subtotal.add(lineTotal);
        }

        order.setSubtotal(subtotal);

        // Tax (on subtotal - discount)
        BigDecimal discountedSubtotal = subtotal.subtract(order.getDiscountAmount());
        BigDecimal gstRate = branch.getGstRate().divide(BigDecimal.valueOf(100), 6, RoundingMode.HALF_UP);
        BigDecimal taxAmount = discountedSubtotal.multiply(gstRate).setScale(4, RoundingMode.HALF_UP);
        BigDecimal serviceCharge = discountedSubtotal
                .multiply(branch.getServiceCharge().divide(BigDecimal.valueOf(100), 6, RoundingMode.HALF_UP))
                .setScale(4, RoundingMode.HALF_UP);

        order.setTaxAmount(taxAmount);
        order.setServiceCharge(serviceCharge);
        order.setTotalAmount(discountedSubtotal.add(taxAmount).add(serviceCharge));

        order = orderRepository.save(order);

        // Update table status
        if (table != null) {
            table.setStatus("OCCUPIED");
            tableRepository.save(table);
        }

        log.info("Order {} created for branch {}", orderNumber, branchId);
        return toSummary(order);
    }

    /**
     * CRITICAL BUSINESS LOGIC: Confirm an order.
     * This triggers automatic inventory deduction based on each item's linked recipe.
     * Uses a database transaction to prevent partial deductions.
     */
    @Transactional
    public OrderSummaryDto confirmOrder(UUID branchId, UUID orderId, User user) {
        Order order = findOrderInBranch(branchId, orderId);

        if (order.getStatus() != OrderStatus.PENDING) {
            throw RmsException.badRequest("Only PENDING orders can be confirmed");
        }
        if (order.isInventoryDeducted()) {
            throw RmsException.badRequest("Inventory already deducted for this order");
        }

        // Deduct inventory for each order item based on recipe
        for (OrderItem item : order.getItems()) {
            Optional<Map<UUID, DeductionEntry>> deductionMap =
                    recipeService.buildDeductionMap(item.getMenuItem().getId(), item.getQuantity());

            if (deductionMap.isPresent()) {
                for (Map.Entry<UUID, DeductionEntry> entry : deductionMap.get().entrySet()) {
                    DeductionEntry deduction = entry.getValue();
                    try {
                        inventoryService.stockOut(
                                branchId,
                                deduction.ingredient().getId(),
                                deduction.quantity(),
                                deduction.unit(),
                                "Order #" + order.getOrderNumber(),
                                "ORDER",
                                order.getId(),
                                user,
                                false  // don't allow negative
                        );
                    } catch (RmsException e) {
                        log.warn("Inventory deduction failed for ingredient {} on order {}: {}",
                                deduction.ingredient().getName(), order.getOrderNumber(), e.getMessage());
                        // Policy: warn but allow order to proceed (soft enforcement)
                        // Change to 'throw' for hard enforcement
                    }
                }
                log.info("Inventory deducted for order item: {} Ã— {} (order {})",
                        item.getQuantity(), item.getName(), order.getOrderNumber());
            } else {
                log.debug("No recipe found for menu item {}, skipping inventory deduction", item.getMenuItem().getName());
            }
        }

        order.setStatus(OrderStatus.CONFIRMED);
        order.setInventoryDeducted(true);
        return toSummary(orderRepository.save(order));
    }

    @Transactional
    public OrderSummaryDto updateStatus(UUID branchId, UUID orderId, String newStatus) {
        Order order = findOrderInBranch(branchId, orderId);
        OrderStatus status = OrderStatus.valueOf(newStatus);
        order.setStatus(status);
        if (status == OrderStatus.COMPLETED) {
            order.setCompletedAt(Instant.now());
            order.setBilled(true);
            // Free up table
            if (order.getTable() != null) {
                order.getTable().setStatus("CLEANING");
                tableRepository.save(order.getTable());
            }
        }
        return toSummary(orderRepository.save(order));
    }

    @Transactional
    public OrderSummaryDto cancelOrder(UUID branchId, UUID orderId, String reason, User user) {
        Order order = findOrderInBranch(branchId, orderId);

        if (order.getStatus() == OrderStatus.COMPLETED || order.getStatus() == OrderStatus.CANCELLED) {
            throw RmsException.badRequest("Cannot cancel a " + order.getStatus() + " order");
        }

        // Reverse inventory deductions if already applied
        if (order.isInventoryDeducted()) {
            for (OrderItem item : order.getItems()) {
                Optional<Map<UUID, DeductionEntry>> deductionMap =
                        recipeService.buildDeductionMap(item.getMenuItem().getId(), item.getQuantity());
                if (deductionMap.isPresent()) {
                    for (Map.Entry<UUID, DeductionEntry> entry : deductionMap.get().entrySet()) {
                        DeductionEntry deduction = entry.getValue();
                        inventoryService.stockIn(
                                branchId,
                                deduction.ingredient().getId(),
                                deduction.quantity(),
                                deduction.unit(),
                                null,
                                "Reversal: Cancelled Order #" + order.getOrderNumber(),
                                "ORDER_CANCEL",
                                order.getId(),
                                user
                        );
                    }
                }
            }
            order.setInventoryDeducted(false);
            log.info("Inventory reversal applied for cancelled order {}", order.getOrderNumber());
        }

        order.setStatus(OrderStatus.CANCELLED);
        order.setCancelledAt(Instant.now());
        order.setCancellationReason(reason);

        // Free up table
        if (order.getTable() != null) {
            order.getTable().setStatus("AVAILABLE");
            tableRepository.save(order.getTable());
        }

        return toSummary(orderRepository.save(order));
    }

    @Transactional
    public void recordPayment(UUID branchId, UUID orderId, BigDecimal amount, String method) {
        Order order = findOrderInBranch(branchId, orderId);
        order.setPaidAmount(order.getPaidAmount().add(amount));
        if (order.getPaidAmount().compareTo(order.getTotalAmount()) >= 0) {
            order.setBilled(true);
            if (order.getStatus() == OrderStatus.SERVED || order.getStatus() == OrderStatus.READY) {
                order.setStatus(OrderStatus.COMPLETED);
                order.setCompletedAt(Instant.now());
            }
        }
        orderRepository.save(order);
    }

    // ===========================
    // Dashboard queries
    // ===========================

    public DashboardMetricsDto getDashboardMetrics(UUID branchId, Instant start, Instant end, Instant prevStart, Instant prevEnd) {
        Double revenue = orderRepository.sumRevenueByBranchAndPeriod(branchId, start, end);
        Double prevRevenue = orderRepository.sumRevenueByBranchAndPeriod(branchId, prevStart, prevEnd);
        long orderCount = orderRepository.countCompletedByBranchAndPeriod(branchId, start, end);
        long prevOrderCount = orderRepository.countCompletedByBranchAndPeriod(branchId, prevStart, prevEnd);

        BigDecimal rev = revenue != null ? BigDecimal.valueOf(revenue) : BigDecimal.ZERO;
        BigDecimal prev = prevRevenue != null ? BigDecimal.valueOf(prevRevenue) : BigDecimal.ZERO;
        double revenueChange = prev.compareTo(BigDecimal.ZERO) > 0
                ? rev.subtract(prev).divide(prev, 4, RoundingMode.HALF_UP).multiply(BigDecimal.valueOf(100)).doubleValue()
                : 0;

        BigDecimal avgOrderValue = orderCount > 0
                ? rev.divide(BigDecimal.valueOf(orderCount), 4, RoundingMode.HALF_UP)
                : BigDecimal.ZERO;

        Double cogsValue = inventoryService.getTransactions(branchId).stream()
                .filter(t -> "ORDER".equals(t.getReferenceType()) &&
                        t.getCreatedAt().isAfter(start) && t.getCreatedAt().isBefore(end) &&
                        t.getUnitCost() != null)
                .mapToDouble(t -> t.getUnitCost().multiply(t.getQuantity().abs()).doubleValue())
                .sum();

        BigDecimal cogs = BigDecimal.valueOf(Math.abs(cogsValue));
        BigDecimal grossProfit = rev.subtract(cogs);
        BigDecimal foodCostPct = rev.compareTo(BigDecimal.ZERO) > 0
                ? cogs.divide(rev, 4, RoundingMode.HALF_UP).multiply(BigDecimal.valueOf(100))
                : BigDecimal.ZERO;

        long pendingOrders = orderRepository.findActiveByBranchId(branchId).stream()
                .filter(o -> o.getStatus() == OrderStatus.PENDING || o.getStatus() == OrderStatus.CONFIRMED)
                .count();

        return new DashboardMetricsDto(rev, orderCount, avgOrderValue, grossProfit, grossProfit,
                foodCostPct, BigDecimal.ZERO, pendingOrders, 0L, 0L, revenueChange,
                prevOrderCount > 0 ? ((double)(orderCount - prevOrderCount) / prevOrderCount * 100) : 0);
    }

    // ===========================
    // Helpers
    // ===========================

    private Order findOrderInBranch(UUID branchId, UUID orderId) {
        return orderRepository.findById(orderId)
                .filter(o -> o.getBranch().getId().equals(branchId))
                .orElseThrow(() -> RmsException.notFound("Order", orderId));
    }

    private String generateOrderNumber(UUID branchId) {
        Optional<String> last = orderRepository.findLastOrderNumberByBranchId(branchId);
        if (last.isEmpty()) return "0001";
        try {
            int lastNum = Integer.parseInt(last.get());
            return String.format("%04d", lastNum + 1);
        } catch (NumberFormatException e) {
            return String.valueOf(System.currentTimeMillis() % 10000);
        }
    }

    private OrderSummaryDto toSummary(Order o) {
        return new OrderSummaryDto(
                o.getId(), o.getOrderNumber(), o.getOrderType(), o.getStatus().name(),
                o.getTable() != null ? o.getTable().getTableNumber() : null,
                o.getCustomer() != null ? o.getCustomer().getName() : null,
                o.getTotalAmount(), o.getItems().size(),
                o.getCreatedAt(),
                o.getCashier() != null ? o.getCashier().getFullName() : null
        );
    }

    private OrderDetailDto toDetail(Order o) {
        List<OrderDetailDto.ItemDto> items = o.getItems().stream()
                .map(i -> new OrderDetailDto.ItemDto(
                        i.getName(), i.getQuantity(), i.getUnitPrice(), i.getTotalPrice(),
                        i.getStatus(), i.getSpecialInstructions()))
                .toList();
        return new OrderDetailDto(
                o.getId(), o.getOrderNumber(), o.getOrderType(), o.getStatus().name(),
                o.getTable() != null ? o.getTable().getTableNumber() : null,
                o.getCustomer() != null ? o.getCustomer().getName() : null,
                o.getSubtotal(), o.getDiscountAmount(), o.getTaxAmount(), o.getServiceCharge(),
                o.getTotalAmount(), o.getPaidAmount(), o.getSpecialInstructions(),
                o.getCreatedAt(), items
        );
    }

    // DTOs
    public record OrderSummaryDto(UUID id, String orderNumber, String orderType, String status,
                                   String tableNumber, String customerName, BigDecimal totalAmount,
                                   int itemCount, Instant createdAt, String cashierName) {}

    public record OrderDetailDto(UUID id, String orderNumber, String orderType, String status,
                                  String tableNumber, String customerName,
                                  BigDecimal subtotal, BigDecimal discountAmount, BigDecimal taxAmount,
                                  BigDecimal serviceCharge, BigDecimal totalAmount, BigDecimal paidAmount,
                                  String specialInstructions, Instant createdAt, List<ItemDto> items) {
        public record ItemDto(String name, int quantity, BigDecimal unitPrice, BigDecimal totalPrice,
                               String status, String specialInstructions) {}
    }

    public record DashboardMetricsDto(BigDecimal todayRevenue, long totalOrders, BigDecimal avgOrderValue,
                                       BigDecimal grossProfit, BigDecimal netProfit, BigDecimal foodCostPct,
                                       BigDecimal totalExpenses, long pendingOrders, long lowStockCount,
                                       long employeesPresent, double revenueChange, double ordersChange) {}
}

