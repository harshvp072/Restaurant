package com.rms.reports;

import com.rms.common.response.ApiResponse;
import com.rms.inventory.InventoryService;
import com.rms.order.OrderService;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/branches/{branchId}/dashboard")
@RequiredArgsConstructor
@Tag(name = "Dashboard")
public class DashboardController {

    private final OrderService orderService;
    private final InventoryService inventoryService;

    @GetMapping("/metrics")
    public ResponseEntity<ApiResponse<OrderService.DashboardMetricsDto>> getMetrics(
            @PathVariable UUID branchId,
            @RequestParam(defaultValue = "TODAY") String filter,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate) {

        DateRange range = DateRange.resolve(filter, startDate, endDate);
        DateRange prev = range.previous();

        return ResponseEntity.ok(ApiResponse.success(
                orderService.getDashboardMetrics(branchId, range.start(), range.end(), prev.start(), prev.end())
        ));
    }

    @GetMapping("/revenue-chart")
    public ResponseEntity<ApiResponse<List<RevenuePoint>>> getRevenueChart(
            @PathVariable UUID branchId,
            @RequestParam(defaultValue = "TODAY") String filter) {

        DateRange range = DateRange.resolve(filter, null, null);
        List<RevenuePoint> data = orderService.getOrders(branchId, null).stream()
                .filter(o -> "COMPLETED".equals(o.status()))
                .filter(o -> o.createdAt() != null && !o.createdAt().isBefore(range.start()) && !o.createdAt().isAfter(range.end()))
                .collect(java.util.stream.Collectors.groupingBy(
                        o -> o.createdAt().atZone(ZoneOffset.UTC).toLocalDate().toString()))
                .entrySet().stream()
                .map(e -> new RevenuePoint(
                        e.getKey(),
                        e.getValue().stream().mapToDouble(o -> o.totalAmount().doubleValue()).sum(),
                        0.0))
                .sorted(java.util.Comparator.comparing(RevenuePoint::date))
                .toList();

        return ResponseEntity.ok(ApiResponse.success(data));
    }

    @GetMapping("/recent-orders")
    public ResponseEntity<ApiResponse<List<OrderService.OrderSummaryDto>>> getRecentOrders(@PathVariable UUID branchId) {
        return ResponseEntity.ok(ApiResponse.success(
                orderService.getOrders(branchId, null).stream().limit(10).toList()
        ));
    }

    @GetMapping("/category-sales")
    public ResponseEntity<ApiResponse<List<?>>> getCategorySales(@PathVariable UUID branchId) {
        return ResponseEntity.ok(ApiResponse.success(List.of()));
    }

    @GetMapping("/top-items")
    public ResponseEntity<ApiResponse<List<?>>> getTopItems(@PathVariable UUID branchId) {
        return ResponseEntity.ok(ApiResponse.success(List.of()));
    }

    // ===========================

    public record RevenuePoint(String date, double revenue, double expenses) {}

    public record DateRange(Instant start, Instant end) {
        public DateRange previous() {
            long duration = end.toEpochMilli() - start.toEpochMilli();
            return new DateRange(start.minusMillis(duration), start);
        }

        public static DateRange resolve(String filter, String startDate, String endDate) {
            LocalDate today = LocalDate.now(ZoneOffset.UTC);
            return switch (filter) {
                case "YESTERDAY" -> of(today.minusDays(1), today.minusDays(1));
                case "LAST_7_DAYS" -> of(today.minusDays(7), today);
                case "LAST_30_DAYS" -> of(today.minusDays(30), today);
                case "THIS_MONTH" -> of(today.withDayOfMonth(1), today);
                case "THIS_YEAR" -> of(today.withDayOfYear(1), today);
                case "CUSTOM" -> {
                    LocalDate s = startDate != null ? LocalDate.parse(startDate) : today;
                    LocalDate e = endDate != null ? LocalDate.parse(endDate) : today;
                    yield of(s, e);
                }
                default -> of(today, today);  // TODAY
            };
        }

        private static DateRange of(LocalDate start, LocalDate end) {
            return new DateRange(
                    start.atStartOfDay(ZoneOffset.UTC).toInstant(),
                    end.plusDays(1).atStartOfDay(ZoneOffset.UTC).toInstant()
            );
        }
    }
}
