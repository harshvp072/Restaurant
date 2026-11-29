package com.rms.restaurant;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserBranchRoleRepository extends JpaRepository<UserBranchRole, UUID> {

    Optional<UserBranchRole> findFirstByUserId(UUID userId);

    List<UserBranchRole> findAllByUserId(UUID userId);

    Optional<UserBranchRole> findByUserIdAndBranchId(UUID userId, UUID branchId);

    boolean existsByUserIdAndBranchId(UUID userId, UUID branchId);
}
