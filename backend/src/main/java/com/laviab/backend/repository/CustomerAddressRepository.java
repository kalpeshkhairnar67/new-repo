package com.laviab.backend.repository;

import com.laviab.backend.entity.CustomerAddress;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CustomerAddressRepository
        extends JpaRepository<CustomerAddress, Long> {

    // All active addresses belonging to a customer
    List<CustomerAddress> findByUserIdAndActiveTrueOrderByDefaultAddressDescCreatedAtDesc(
            Long userId
    );

    // Find an address only if it belongs to the specified customer
    Optional<CustomerAddress> findByIdAndUserIdAndActiveTrue(
            Long id,
            Long userId
    );

    // Find the customer's active default address
    Optional<CustomerAddress> findFirstByUserIdAndDefaultAddressTrueAndActiveTrue(
            Long userId
    );

    // Check whether the customer has any active addresses
    boolean existsByUserIdAndActiveTrue(Long userId);
}