package com.laviab.backend.controller.admin;

import com.laviab.backend.dto.response.UserResponse;
import com.laviab.backend.service.admin.AdminUserService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
public class AdminUserController {

    private final AdminUserService adminUserService;

    public AdminUserController(AdminUserService adminUserService) {
        this.adminUserService = adminUserService;
    }

    @GetMapping("/buyers")
    public ResponseEntity<List<UserResponse>> getBuyers() {
        return ResponseEntity.ok(adminUserService.getAllBuyers());
    }

    @GetMapping("/buyers/{id}")
    public ResponseEntity<UserResponse> getBuyerById(@PathVariable Long id) {
        return ResponseEntity.ok(adminUserService.getBuyerById(id));
    }

    @GetMapping("/employees")
    public ResponseEntity<List<UserResponse>> getEmployees() {
        return ResponseEntity.ok(adminUserService.getAllEmployees());
    }
}


