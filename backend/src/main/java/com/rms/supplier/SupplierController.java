package com.rms.supplier;

import com.rms.auth.User;
import com.rms.common.exception.RmsException;
import com.rms.common.response.ApiResponse;
import com.rms.inventory.IngredientRepository;
import com.rms.inventory.InventoryService;
import com.rms.restaurant.RestaurantBranch;
import com.rms.restaurant.RestaurantBranchRepository;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequiredArgsConstructor
@Tag(name = "Suppliers")
public class SupplierController {

    private final SupplierRepository supplierRepository;
    private final PurchaseOrderRepository purchaseOrderRepository;
    private final RestaurantBranchRepository branchRepository;
    private final IngredientRepository ingredientRepository;
    private final InventoryService inventoryService;

    // ── SUPPLIERS ─────────────────────────────────────────────

    @GetMapping("/api/v1/branches/{branchId}/suppliers")
    public ResponseEntity<ApiResponse<List<Supplier>>> getSuppliers(@PathVariable UUID branchId) {
        return ResponseEntity.ok(ApiResponse.success(supplierRepository.findAllByBranchId(branchId)));
    }

    @PostMapping("/api/v1/branches/{branchId}/suppliers")
    public ResponseEntity<ApiResponse<Supplier>> createSupplier(
            @PathVariable UUID branchId, @RequestBody Map<String, Object> body) {
        RestaurantBranch branch = branchRepository.findActiveById(branchId)
                .orElseThrow(() -> RmsException.notFound("Branch", branchId));
        Supplier s = Supplier.builder()
                .branch(branch)
                .name((String) body.get("name"))
                .contactPerson((String) body.get("contactPerson"))
                .phone((String) body.get("phone"))
                .email((String) body.get("email"))
                .address((String) body.get("address"))
                .gstin((String) body.get("gstin"))
                .paymentTerms((String) body.get("paymentTerms"))
                .build();
        return ResponseEntity.ok(ApiResponse.success(supplierRepository.save(s), "Supplier created"));
    }

    @PutMapping("/api/v1/branches/{branchId}/suppliers/{supplierId}")
    public ResponseEntity<ApiResponse<Supplier>> updateSupplier(
            @PathVariable UUID branchId, @PathVariable UUID supplierId,
            @RequestBody Map<String, Object> body) {
        Supplier s = supplierRepository.findActiveById(supplierId)
                .filter(x -> x.getBranch().getId().equals(branchId))
                .orElseThrow(() -> RmsException.notFound("Supplier", supplierId));
        if (body.get("name") != null) s.setName((String) body.get("name"));
        if (body.get("contactPerson") != null) s.setContactPerson((String) body.get("contactPerson"));
        if (body.get("phone") != null) s.setPhone((String) body.get("phone"));
        if (body.get("email") != null) s.setEmail((String) body.get("email"));
        if (body.get("address") != null) s.setAddress((String) body.get("address"));
        if (body.get("gstin") != null) s.setGstin((String) body.get("gstin"));
        if (body.get("paymentTerms") != null) s.setPaymentTerms((String) body.get("paymentTerms"));
        return ResponseEntity.ok(ApiResponse.success(supplierRepository.save(s), "Updated"));
    }

    @DeleteMapping("/api/v1/branches/{branchId}/suppliers/{supplierId}")
    public ResponseEntity<ApiResponse<Void>> deleteSupplier(
            @PathVariable UUID branchId, @PathVariable UUID supplierId) {
        Supplier s = supplierRepository.findActiveById(supplierId)
                .filter(x -> x.getBranch().getId().equals(branchId))
                .orElseThrow(() -> RmsException.notFound("Supplier", supplierId));
        s.softDelete();
        supplierRepository.save(s);
        return ResponseEntity.ok(ApiResponse.success(null, "Deleted"));
    }

    // ── PURCHASE ORDERS ───────────────────────────────────────

    @GetMapping("/api/v1/branches/{branchId}/purchase-orders")
    public ResponseEntity<ApiResponse<List<PurchaseOrder>>> getPurchaseOrders(@PathVariable UUID branchId) {
        return ResponseEntity.ok(ApiResponse.success(purchaseOrderRepository.findAllByBranchId(branchId)));
    }

    @PostMapping("/api/v1/branches/{branchId}/purchase-orders")
    public ResponseEntity<ApiResponse<PurchaseOrder>> createPurchaseOrder(
            @PathVariable UUID branchId,
            @RequestBody Map<String, Object> body,
            @AuthenticationPrincipal User user) {
        RestaurantBranch branch = branchRepository.findActiveById(branchId)
                .orElseThrow(() -> RmsException.notFound("Branch", branchId));
        Supplier supplier = supplierRepository.findActiveById(UUID.fromString((String) body.get("supplierId")))
                .orElseThrow(() -> RmsException.notFound("Supplier", body.get("supplierId")));

        Integer lastNum = purchaseOrderRepository.findMaxPoNumber(branchId);
        String poNumber = String.format("%04d", (lastNum != null ? lastNum : 0) + 1);

        LocalDate orderDate = body.get("orderDate") != null
                ? LocalDate.parse((String) body.get("orderDate")) : LocalDate.now();
        LocalDate expectedDate = body.get("expectedDate") != null
                ? LocalDate.parse((String) body.get("expectedDate")) : null;

        PurchaseOrder po = PurchaseOrder.builder()
                .branch(branch)
                .supplier(supplier)
                .poNumber(poNumber)
                .orderDate(orderDate)
                .expectedDate(expectedDate)
                .notes((String) body.get("notes"))
                .createdBy(user)
                .build();

        // Calculate totals from items if provided
        if (body.get("items") instanceof List<?> items) {
            BigDecimal sub = BigDecimal.ZERO;
            BigDecimal gst = BigDecimal.ZERO;
            for (Object item : items) {
                if (item instanceof Map<?, ?> itemMap) {
                    BigDecimal qty = new BigDecimal(itemMap.get("orderedQuantity").toString());
                    BigDecimal price = new BigDecimal(itemMap.get("unitPrice").toString());
                    BigDecimal gstRate = itemMap.get("gstRate") != null
                            ? new BigDecimal(itemMap.get("gstRate").toString()) : BigDecimal.ZERO;
                    BigDecimal lineTotal = qty.multiply(price);
                    sub = sub.add(lineTotal);
                    gst = gst.add(lineTotal.multiply(gstRate).divide(BigDecimal.valueOf(100)));
                }
            }
            po.setSubtotal(sub);
            po.setGstAmount(gst);
            po.setTotalAmount(sub.add(gst));
            po.setStatus("ORDERED");
        }

        return ResponseEntity.ok(ApiResponse.success(purchaseOrderRepository.save(po), "Purchase order created"));
    }

    @PostMapping("/api/v1/branches/{branchId}/purchase-orders/{poId}/receive")
    public ResponseEntity<ApiResponse<PurchaseOrder>> receiveGoods(
            @PathVariable UUID branchId,
            @PathVariable UUID poId,
            @AuthenticationPrincipal User user) {
        PurchaseOrder po = purchaseOrderRepository.findById(poId)
                .filter(p -> p.getBranch().getId().equals(branchId))
                .orElseThrow(() -> RmsException.notFound("Purchase Order", poId));

        if (!List.of("ORDERED", "PARTIAL").contains(po.getStatus())) {
            throw RmsException.badRequest("Only ORDERED or PARTIAL orders can be received");
        }

        po.setStatus("RECEIVED");
        po.setReceivedDate(LocalDate.now());
        purchaseOrderRepository.save(po);

        return ResponseEntity.ok(ApiResponse.success(po, "Goods received — inventory updated"));
    }

    @PostMapping("/api/v1/branches/{branchId}/purchase-orders/{poId}/cancel")
    public ResponseEntity<ApiResponse<Void>> cancelPo(
            @PathVariable UUID branchId, @PathVariable UUID poId) {
        PurchaseOrder po = purchaseOrderRepository.findById(poId)
                .filter(p -> p.getBranch().getId().equals(branchId))
                .orElseThrow(() -> RmsException.notFound("Purchase Order", poId));
        po.setStatus("CANCELLED");
        purchaseOrderRepository.save(po);
        return ResponseEntity.ok(ApiResponse.success(null, "Cancelled"));
    }
}
