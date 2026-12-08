package com.laviab.backend.controller.admin;

import com.laviab.backend.service.admin.CompanyFaqService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/admin/company-faqs")
@CrossOrigin
public class CompanyFaqController {

    private final CompanyFaqService companyFaqService;

    public CompanyFaqController(CompanyFaqService companyFaqService) {
        this.companyFaqService = companyFaqService;
    }

    // Get all FAQs
    @GetMapping
    public ResponseEntity<?> getAllFaqs() {
        return ResponseEntity.ok(companyFaqService.getAllFaqs());
    }

    // Get FAQ by ID
    @GetMapping("/{id}")
    public ResponseEntity<?> getFaqById(@PathVariable Long id) {
        return ResponseEntity.ok(companyFaqService.getFaqById(id));
    }

    // Add FAQ
    @PostMapping
    public ResponseEntity<?> createFaq(@RequestBody Map<String, Object> request) {
        return ResponseEntity.ok(companyFaqService.createFaq(request));
    }

    // Update FAQ
    @PutMapping("/{id}")
    public ResponseEntity<?> updateFaq(
            @PathVariable Long id,
            @RequestBody Map<String, Object> request
    ) {
        return ResponseEntity.ok(companyFaqService.updateFaq(id, request));
    }

    // Activate / Deactivate FAQ
    @PatchMapping("/{id}/status")
    public ResponseEntity<?> updateFaqStatus(
            @PathVariable Long id,
            @RequestBody Map<String, Object> request
    ) {
        return ResponseEntity.ok(
                companyFaqService.updateFaqStatus(id, request)
        );
    }

    // Delete FAQ
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteFaq(@PathVariable Long id) {
        return ResponseEntity.ok(companyFaqService.deleteFaq(id));
    }
}