package com.rms.customer;

import com.rms.common.exception.RmsException;
import com.rms.common.response.ApiResponse;
import com.rms.restaurant.RestaurantBranch;
import com.rms.restaurant.RestaurantBranchRepository;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/branches/{branchId}/customers")
@RequiredArgsConstructor
@Tag(name = "Customers")
public class CustomerController {

    private final CustomerRepository customerRepository;
    private final RestaurantBranchRepository branchRepository;

    @GetMapping
    public ResponseEntity<ApiResponse<List<Customer>>> getCustomers(@PathVariable UUID branchId) {
        return ResponseEntity.ok(ApiResponse.success(customerRepository.findAllByBranchId(branchId)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<Customer>> create(
            @PathVariable UUID branchId, @RequestBody Map<String, Object> body) {
        RestaurantBranch branch = branchRepository.findActiveById(branchId)
                .orElseThrow(() -> RmsException.notFound("Branch", branchId));

        Customer customer = Customer.builder()
                .branch(branch)
                .name((String) body.get("name"))
                .phone((String) body.get("phone"))
                .email((String) body.get("email"))
                .address((String) body.get("address"))
                .notes((String) body.get("notes"))
                .dateOfBirth(body.get("dateOfBirth") != null ? LocalDate.parse((String) body.get("dateOfBirth")) : null)
                .build();

        return ResponseEntity.ok(ApiResponse.success(customerRepository.save(customer), "Customer created"));
    }

    @GetMapping("/{customerId}")
    public ResponseEntity<ApiResponse<Customer>> get(
            @PathVariable UUID branchId, @PathVariable UUID customerId) {
        Customer customer = customerRepository.findById(customerId)
                .filter(c -> c.getBranch() != null && c.getBranch().getId().equals(branchId))
                .orElseThrow(() -> RmsException.notFound("Customer", customerId));
        return ResponseEntity.ok(ApiResponse.success(customer));
    }

    @PutMapping("/{customerId}")
    public ResponseEntity<ApiResponse<Customer>> update(
            @PathVariable UUID branchId, @PathVariable UUID customerId,
            @RequestBody Map<String, Object> body) {
        Customer customer = customerRepository.findById(customerId)
                .filter(c -> c.getBranch() != null && c.getBranch().getId().equals(branchId))
                .orElseThrow(() -> RmsException.notFound("Customer", customerId));

        if (body.get("name") != null) customer.setName((String) body.get("name"));
        if (body.get("phone") != null) customer.setPhone((String) body.get("phone"));
        if (body.get("email") != null) customer.setEmail((String) body.get("email"));
        if (body.get("notes") != null) customer.setNotes((String) body.get("notes"));
        if (body.get("membershipLevel") != null) customer.setMembershipLevel((String) body.get("membershipLevel"));

        return ResponseEntity.ok(ApiResponse.success(customerRepository.save(customer), "Updated"));
    }
}
