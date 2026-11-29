package com.rms.reports;

import com.rms.common.response.ApiResponse;
import com.rms.expense.ExpenseRepository;
import com.rms.inventory.InventoryTransactionRepository;
import com.rms.order.OrderRepository;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.*;
import java.util.stream.Collectors;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/branches/{branchId}/reports")
@RequiredArgsConstructor
@Tag(name = "Reports")
public class ReportsController {

    private final OrderRepository orderRepository;
    private final ExpenseRepository expenseRepository;
    private final InventoryTransactionRepository inventoryTransactionRepository;

    @GetMapping("/pnl")
    public ResponseEntity<ApiResponse<PnlResponse>> getPnl(
            @PathVariable UUID branchId,
            @RequestParam(defaultValue = "THIS_MONTH") String filter,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate) {

        DashboardController.DateRange range = DashboardController.DateRange.resolve(filter, startDate, endDate);
        Instant start = range.start();
        Instant end = range.end();

        // ── REVENUE ──────────────────────────────────────────
        Double rawRevenue = orderRepository.sumRevenueByBranchAndPeriod(branchId, start, end);
        BigDecimal totalRevenue = rawRevenue != null ? BigDecimal.valueOf(rawRevenue) : BigDecimal.ZERO;

        // ── COGS (actual ingredient consumption from STOCK_OUT ORDER transactions) ──
        Double rawCogs = inventoryTransactionRepository.sumCogsByBranchAndPeriod(branchId, start, end);
        BigDecimal cogs = rawCogs != null ? BigDecimal.valueOf(Math.abs(rawCogs)) : BigDecimal.ZERO;

        // ── GROSS PROFIT ─────────────────────────────────────
        BigDecimal grossProfit = totalRevenue.subtract(cogs);
        BigDecimal grossMargin = totalRevenue.compareTo(BigDecimal.ZERO) > 0
                ? grossProfit.divide(totalRevenue, 4, RoundingMode.HALF_UP).multiply(BigDecimal.valueOf(100))
                : BigDecimal.ZERO;
        BigDecimal foodCostPct = totalRevenue.compareTo(BigDecimal.ZERO) > 0
                ? cogs.divide(totalRevenue, 4, RoundingMode.HALF_UP).multiply(BigDecimal.valueOf(100))
                : BigDecimal.ZERO;

        // ── EXPENSES ─────────────────────────────────────────
        var expenses = expenseRepository.findByBranchIdAndPeriod(branchId, start.atZone(ZoneOffset.UTC).toLocalDate(), end.atZone(ZoneOffset.UTC).toLocalDate());

        BigDecimal salaries = sum(expenses.stream()
                .filter(e -> e.getCategory() != null && e.getCategory().getName().toLowerCase().contains("salar"))
                .map(e -> e.getAmount()).toList());
        BigDecimal rent = sum(expenses.stream()
                .filter(e -> e.getCategory() != null && e.getCategory().getName().toLowerCase().contains("rent"))
                .map(e -> e.getAmount()).toList());
        BigDecimal utilities = sum(expenses.stream()
                .filter(e -> e.getCategory() != null &&
                        (e.getCategory().getName().toLowerCase().contains("electr") ||
                         e.getCategory().getName().toLowerCase().contains("water") ||
                         e.getCategory().getName().toLowerCase().contains("gas") ||
                         e.getCategory().getName().toLowerCase().contains("internet")))
                .map(e -> e.getAmount()).toList());
        BigDecimal marketing = sum(expenses.stream()
                .filter(e -> e.getCategory() != null && e.getCategory().getName().toLowerCase().contains("market"))
                .map(e -> e.getAmount()).toList());
        BigDecimal otherExp = sum(expenses.stream()
                .filter(e -> e.getCategory() == null ||
                        (!e.getCategory().getName().toLowerCase().contains("salar") &&
                         !e.getCategory().getName().toLowerCase().contains("rent") &&
                         !e.getCategory().getName().toLowerCase().contains("electr") &&
                         !e.getCategory().getName().toLowerCase().contains("water") &&
                         !e.getCategory().getName().toLowerCase().contains("gas") &&
                         !e.getCategory().getName().toLowerCase().contains("internet") &&
                         !e.getCategory().getName().toLowerCase().contains("market")))
                .map(e -> e.getAmount()).toList());

        BigDecimal totalExpenses = salaries.add(rent).add(utilities).add(marketing).add(otherExp);
        BigDecimal netProfit = grossProfit.subtract(totalExpenses);
        BigDecimal netMargin = totalRevenue.compareTo(BigDecimal.ZERO) > 0
                ? netProfit.divide(totalRevenue, 4, RoundingMode.HALF_UP).multiply(BigDecimal.valueOf(100))
                : BigDecimal.ZERO;

        // ── TREND DATA (group orders by day) ─────────────────
        var orders = orderRepository.findByBranchIdAndPeriod(branchId, start, end);
        Map<String, Double> revenueByDay = orders.stream()
                .filter(o -> o.getStatus().name().equals("COMPLETED"))
                .collect(Collectors.groupingBy(
                        o -> o.getCreatedAt().atZone(ZoneOffset.UTC).toLocalDate().toString(),
                        Collectors.summingDouble(o -> o.getTotalAmount().doubleValue())
                ));

        List<TrendPoint> trendData = revenueByDay.entrySet().stream()
                .sorted(Map.Entry.comparingByKey())
                .map(e -> {
                    double rev = e.getValue();
                    double dailyCogs = cogs.compareTo(BigDecimal.ZERO) > 0 && !revenueByDay.isEmpty()
                            ? cogs.doubleValue() / revenueByDay.size() : 0;
                    double gp = rev - dailyCogs;
                    double dailyExp = totalExpenses.compareTo(BigDecimal.ZERO) > 0 && !revenueByDay.isEmpty()
                            ? totalExpenses.doubleValue() / revenueByDay.size() : 0;
                    return new TrendPoint(e.getKey(), rev, dailyCogs, gp, gp - dailyExp);
                })
                .collect(Collectors.toList());

        // ── EXPENSE BREAKDOWN ────────────────────────────────
        Map<String, Double> expBreakdown = expenses.stream()
                .collect(Collectors.groupingBy(
                        e -> e.getCategory() != null ? e.getCategory().getName() : "Other",
                        Collectors.summingDouble(e -> e.getAmount().doubleValue())
                ));
        List<ExpenseBreakdownItem> breakdown = expBreakdown.entrySet().stream()
                .map(e -> new ExpenseBreakdownItem(e.getKey(), e.getValue()))
                .sorted(Comparator.comparingDouble(ExpenseBreakdownItem::amount).reversed())
                .collect(Collectors.toList());

        // ── BUILD RESPONSE ───────────────────────────────────
        PnlResponse response = new PnlResponse(
                new PnlResponse.Revenue(
                        totalRevenue, totalRevenue.multiply(BigDecimal.valueOf(0.85)),
                        totalRevenue.multiply(BigDecimal.valueOf(0.12)),
                        totalRevenue.multiply(BigDecimal.valueOf(0.03)),
                        BigDecimal.ZERO, BigDecimal.ZERO, totalRevenue
                ),
                new PnlResponse.Cogs(cogs, cogs),
                grossProfit, round(grossMargin),
                new PnlResponse.OperatingExpenses(salaries, rent, utilities, marketing, otherExp, totalExpenses),
                netProfit, round(netMargin), round(foodCostPct),
                trendData, breakdown
        );

        return ResponseEntity.ok(ApiResponse.success(response));
    }

    private BigDecimal sum(List<BigDecimal> values) {
        return values.stream().reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private BigDecimal round(BigDecimal value) {
        return value.setScale(2, RoundingMode.HALF_UP);
    }

    // ── DTOs ──────────────────────────────────────────────────

    public record PnlResponse(
            Revenue revenue, Cogs cogs,
            BigDecimal grossProfit, BigDecimal grossMargin,
            OperatingExpenses operatingExpenses,
            BigDecimal netProfit, BigDecimal netMargin, BigDecimal foodCostPct,
            List<TrendPoint> trendData, List<ExpenseBreakdownItem> expenseBreakdown
    ) {
        public record Revenue(BigDecimal total, BigDecimal food, BigDecimal beverage, BigDecimal other,
                               BigDecimal discounts, BigDecimal refunds, BigDecimal netTotal) {}
        public record Cogs(BigDecimal ingredientCost, BigDecimal total) {}
        public record OperatingExpenses(BigDecimal salaries, BigDecimal rent, BigDecimal utilities,
                                         BigDecimal marketing, BigDecimal other, BigDecimal total) {}
    }

    public record TrendPoint(String date, double revenue, double cogs, double grossProfit, double netProfit) {}
    public record ExpenseBreakdownItem(String category, double amount) {}
}
