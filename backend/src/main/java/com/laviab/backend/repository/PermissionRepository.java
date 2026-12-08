package com.laviab.backend.repository;

import com.laviab.backend.entity.Permission;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface PermissionRepository
        extends JpaRepository<Permission, Long> {

    List<Permission> findAllByActiveTrueOrderByModuleAscNameAsc();

    List<Permission> findAllByIdInAndActiveTrue(
            Collection<Long> ids
    );

    List<Permission> findAllByActiveTrue();
}