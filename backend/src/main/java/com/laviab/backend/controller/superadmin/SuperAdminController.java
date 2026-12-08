// package com.laviab.backend.controller.superadmin;

// import com.laviab.backend.dto.response.UserResponse;
// import com.laviab.backend.service.superadmin.SuperAdminService;
// import org.springframework.http.HttpStatus;
// import org.springframework.http.ResponseEntity;
// import org.springframework.web.bind.annotation.*;

// import java.util.List;
// import java.util.Map;

// @RestController
// @RequestMapping("/api/super")
// public class SuperAdminController {

//     private final SuperAdminService superAdminService;

//     public SuperAdminController(SuperAdminService superAdminService) {
//         this.superAdminService = superAdminService;
//     }

//     @GetMapping("/admins")
//     public ResponseEntity<List<UserResponse>> getAdmins() {
//         return ResponseEntity.ok(superAdminService.getAllAdmins());
//     }

//     @PostMapping("/admins")
//     public ResponseEntity<UserResponse> createAdmin(@RequestBody Map<String, String> body) {
//         String email = body.getOrDefault("email", "");
//         String name = body.getOrDefault("name", "");
//         String password = body.getOrDefault("password", "");
//         String phone = body.getOrDefault("phone", "");

//         UserResponse created = superAdminService.createAdmin(name, email, password, phone);
//         return ResponseEntity.status(HttpStatus.CREATED).body(created);
//     }

//     @PatchMapping("/admins/{id}/active")
//     public ResponseEntity<UserResponse> toggleAdminStatus(
//             @PathVariable Long id,
//             @RequestBody Map<String, Boolean> body
//     ) {
//         Boolean active = body.get("active");
//         UserResponse updated = superAdminService.toggleAdminStatus(id, active);
//         return ResponseEntity.ok(updated);
//     }
// }



package com.laviab.backend.controller.superadmin;

import com.laviab.backend.dto.response.UserResponse;
import com.laviab.backend.service.superadmin.SuperAdminService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/super")
public class SuperAdminController {

    private final SuperAdminService superAdminService;

    public SuperAdminController(SuperAdminService superAdminService) {
        this.superAdminService = superAdminService;
    }

    @GetMapping("/admins")
    public ResponseEntity<List<UserResponse>> getAdmins() {
        return ResponseEntity.ok(superAdminService.getAllAdmins());
    }

    @PostMapping("/admins")
    public ResponseEntity<UserResponse> createAdmin(@RequestBody Map<String, String> body) {
        String email = body.getOrDefault("email", "");
        String name = body.getOrDefault("name", "");
        String password = body.getOrDefault("password", "");
        String phone = body.getOrDefault("phone", "");

        UserResponse created = superAdminService.createAdmin(name, email, password, phone);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PatchMapping("/admins/{id}/active")
    public ResponseEntity<UserResponse> toggleAdminStatus(
            @PathVariable Long id,
            @RequestBody Map<String, Boolean> body
    ) {
        Boolean active = body.get("active");
        UserResponse updated = superAdminService.toggleAdminStatus(id, active);
        return ResponseEntity.ok(updated);
    }

    @PutMapping("/admins/{id}")
    public ResponseEntity<UserResponse> updateAdmin(
            @PathVariable Long id,
            @RequestBody Map<String, String> body
    ) {
        return ResponseEntity.ok(superAdminService.updateAdmin(
                id,
                body.getOrDefault("name", ""),
                body.getOrDefault("phone", ""),
                body.getOrDefault("password", "")
        ));
    }

    @DeleteMapping("/admins/{id}")
    public ResponseEntity<Void> deleteAdmin(@PathVariable Long id) {
        superAdminService.deleteAdmin(id);
        return ResponseEntity.noContent().build();
    }
}