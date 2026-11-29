package com.rms.restaurant;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.rms.auth.User;
import com.rms.common.audit.BaseEntity;
import jakarta.persistence.*;
import lombok.*;

@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
@Entity
@Table(name = "restaurants")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Restaurant extends BaseEntity {

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "owner_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private User owner;

    @Column(nullable = false, length = 255)
    private String name;

    @Column(name = "legal_name", length = 255)
    private String legalName;

    @Column(length = 20)
    private String gstin;

    @Column(name = "logo_url")
    private String logoUrl;

    @Column(name = "cuisine_type", length = 100)
    private String cuisineType;

    @Column(name = "currency_code", length = 3)
    @Builder.Default
    private String currencyCode = "INR";

    @Column(length = 50)
    @Builder.Default
    private String timezone = "Asia/Kolkata";

    @Column(name = "is_active", nullable = false)
    @Builder.Default
    private boolean isActive = true;
}
