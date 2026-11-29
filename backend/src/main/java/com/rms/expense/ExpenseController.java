package com.rms.expense;

import com.rms.auth.User;
import com.rms.common.exception.RmsException;
import com.rms.common.response.ApiResponse;
import com.rms.restaurant.RestaurantBranch;
import com.rms.restaurant.RestaurantBranchRepository;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequiredArgsConstructor
@Tag(name = "Expenses")
public class ExpenseController {

    private final ExpenseRepository expenseRepository;
    private final ExpenseCategoryRepository categoryRepository;
    private final RestaurantBranchRepository branchRepository;

    // ── CATEGORIES ────────────────────────────────────────────

    @GetMapping("/api/v1/branches/{branchId}/expense-categories")
    public ResponseEntity<ApiResponse<List<ExpenseCategory>>> getCategories(@PathVariable UUID branchId) {
        return ResponseEntity.ok(ApiResponse.success(categoryRepository.findAllByBranchId(branchId)));
    }

    @PostMapping("/api/v1/branches/{branchId}/expense-categories")
    public ResponseEntity<ApiResponse<ExpenseCategory>> createCategory(
            @PathVariable UUID branchId, @RequestBody Map<String, String> body) {
        RestaurantBranch branch = branchRepository.findActiveById(branchId)
                .orElseThrow(() -> RmsException.notFound("Branch", branchId));
        ExpenseCategory cat = ExpenseCategory.builder()
                .branch(branch).name(body.get("name")).build();
        return ResponseEntity.ok(ApiResponse.success(categoryRepository.save(cat)));
    }

    // ── EXPENSES ─────────────────────────────────────────────

    @GetMapping("/api/v1/branches/{branchId}/expenses")
    public ResponseEntity<ApiResponse<List<Expense>>> getExpenses(@PathVariable UUID branchId) {
        return ResponseEntity.ok(ApiResponse.success(expenseRepository.findAllByBranchId(branchId)));
    }

    @PostMapping("/api/v1/branches/{branchId}/expenses")
    public ResponseEntity<ApiResponse<Expense>> createExpense(
            @PathVariable UUID branchId,
            @RequestBody Map<String, Object> body,
            @AuthenticationPrincipal User user) {

        RestaurantBranch branch = branchRepository.findActiveById(branchId)
                .orElseThrow(() -> RmsException.notFound("Branch", branchId));

        ExpenseCategory category = null;
        if (body.get("categoryId") != null) {
            category = categoryRepository.findById(UUID.fromString((String) body.get("categoryId"))).orElse(null);
        }

        LocalDate expenseDate = body.get("expenseDate") != null
                ? LocalDate.parse((String) body.get("expenseDate"))
                : LocalDate.now();

        Expense expense = Expense.builder()
                .branch(branch)
                .category(category)
                .title((String) body.get("title"))
                .amount(new BigDecimal(body.get("amount").toString()))
                .paymentMethod((String) body.get("paymentMethod"))
                .expenseDate(expenseDate)
                .isRecurring(Boolean.parseBoolean(body.getOrDefault("isRecurring", "false").toString()))
                .recurrenceType((String) body.get("recurrenceType"))
                .notes((String) body.get("notes"))
                .createdBy(user)
                .build();

        return ResponseEntity.ok(ApiResponse.success(expenseRepository.save(expense), "Expense recorded"));
    }

    @PutMapping("/api/v1/branches/{branchId}/expenses/{expenseId}")
    public ResponseEntity<ApiResponse<Expense>> updateExpense(
            @PathVariable UUID branchId, @PathVariable UUID expenseId,
            @RequestBody Map<String, Object> body) {

        Expense expense = expenseRepository.findById(expenseId)
                .filter(e -> e.getBranch().getId().equals(branchId))
                .orElseThrow(() -> RmsException.notFound("Expense", expenseId));

        if (body.get("title") != null) expense.setTitle((String) body.get("title"));
        if (body.get("amount") != null) expense.setAmount(new BigDecimal(body.get("amount").toString()));
        if (body.get("paymentMethod") != null) expense.setPaymentMethod((String) body.get("paymentMethod"));
        if (body.get("expenseDate") != null) expense.setExpenseDate(LocalDate.parse((String) body.get("expenseDate")));
        if (body.get("notes") != null) expense.setNotes((String) body.get("notes"));

        if (body.get("categoryId") != null) {
            categoryRepository.findById(UUID.fromString((String) body.get("categoryId")))
                    .ifPresent(expense::setCategory);
        }

        return ResponseEntity.ok(ApiResponse.success(expenseRepository.save(expense), "Updated"));
    }

    @DeleteMapping("/api/v1/branches/{branchId}/expenses/{expenseId}")
    public ResponseEntity<ApiResponse<Void>> deleteExpense(
            @PathVariable UUID branchId, @PathVariable UUID expenseId) {
        Expense expense = expenseRepository.findById(expenseId)
                .filter(e -> e.getBranch().getId().equals(branchId))
                .orElseThrow(() -> RmsException.notFound("Expense", expenseId));
        expense.setDeletedAt(java.time.Instant.now());
        expenseRepository.save(expense);
        return ResponseEntity.ok(ApiResponse.success(null, "Deleted"));
    }
}
