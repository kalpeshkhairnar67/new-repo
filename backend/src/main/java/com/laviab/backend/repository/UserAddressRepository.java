package com.laviab.backend.repository;

import com.laviab.backend.entity.UserAddress;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface UserAddressRepository
        extends JpaRepository<UserAddress, Long> {

    List<UserAddress> findByUser_IdAndActiveTrueOrderByDefaultAddressDescCreatedAtDesc(
            Long userId
    );

    Optional<UserAddress> findByUser_IdAndIdAndActiveTrue(
            Long userId,
            Long addressId
    );

    boolean existsByUser_IdAndActiveTrue(Long userId);

    @Modifying
    @Query("""
        UPDATE UserAddress a
        SET a.defaultAddress = false
        WHERE a.user.id = :userId
          AND a.active = true
        """)
    int clearDefaultAddress(@Param("userId") Long userId);
}