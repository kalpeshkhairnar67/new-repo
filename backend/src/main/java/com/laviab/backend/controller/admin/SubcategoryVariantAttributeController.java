
package com.laviab.backend.controller.admin;

import com.laviab.backend.entity.SubcategoryVariantAttribute;
import com.laviab.backend.repository.ProductAttributeOptionRepository;
import com.laviab.backend.repository.SubcategoryVariantAttributeRepository;
import com.laviab.backend.repository.SubcategoryRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/catalogue/subcategories")
public class SubcategoryVariantAttributeController {

    private final SubcategoryVariantAttributeRepository repo;
    private final ProductAttributeOptionRepository optionRepo;
    private final SubcategoryRepository subcategoryRepo;

    public SubcategoryVariantAttributeController(
            SubcategoryVariantAttributeRepository repo,
            ProductAttributeOptionRepository optionRepo,
            SubcategoryRepository subcategoryRepo) {
        this.repo = repo;
        this.optionRepo = optionRepo;
        this.subcategoryRepo = subcategoryRepo;
    }

    @GetMapping("/{subcategoryId}/variant-attributes")
    public List<VariantAttributeResponse> getVariantAttributes(
            @PathVariable Long subcategoryId,
            @RequestParam(defaultValue = "false") boolean includeInactive) {
        List<SubcategoryVariantAttribute> attributes = includeInactive
            ? repo.findBySubcategoryIdOrderByDisplayOrderAscIdAsc(subcategoryId)
            : repo.findBySubcategoryIdAndActiveTrueOrderByDisplayOrderAsc(subcategoryId);
        return attributes
            .stream()
            .map(SubcategoryVariantAttributeController::toResponse)
            .toList();
    }

    @PostMapping("/{subcategoryId}/variant-attributes")
    public ResponseEntity<?> create(
            @PathVariable Long subcategoryId,
            @Valid @RequestBody VariantAttributeRequest request) {
        if (!subcategoryRepo.existsById(subcategoryId)) return ResponseEntity.notFound().build();

        SubcategoryVariantAttribute attribute = new SubcategoryVariantAttribute();
        apply(attribute, request);
        attribute.setSubcategoryId(subcategoryId);

        try {
            return ResponseEntity.status(HttpStatus.CREATED).body(toResponse(repo.save(attribute)));
        } catch (DataIntegrityViolationException exception) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(error("An attribute with this code already exists for the subcategory."));
        }
    }

    @PutMapping("/{subcategoryId}/variant-attributes/{attributeId}")
    public ResponseEntity<?> update(
            @PathVariable Long subcategoryId,
            @PathVariable Long attributeId,
            @Valid @RequestBody VariantAttributeRequest request) {
        SubcategoryVariantAttribute attribute = repo.findById(attributeId).orElse(null);
        if (attribute == null || !subcategoryId.equals(attribute.getSubcategoryId())) {
            return ResponseEntity.notFound().build();
        }

        apply(attribute, request);
        try {
            return ResponseEntity.ok(toResponse(repo.save(attribute)));
        } catch (DataIntegrityViolationException exception) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(error("An attribute with this code already exists for the subcategory."));
        }
    }

    @DeleteMapping("/{subcategoryId}/variant-attributes/{attributeId}")
    public ResponseEntity<?> delete(
            @PathVariable Long subcategoryId,
            @PathVariable Long attributeId) {
        SubcategoryVariantAttribute attribute = repo.findById(attributeId).orElse(null);
        if (attribute == null || !subcategoryId.equals(attribute.getSubcategoryId())) {
            return ResponseEntity.notFound().build();
        }
        if (optionRepo.existsBySubcategoryAttributeId(attributeId)) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(error("This attribute is used by product options. Deactivate it instead of deleting it."));
        }

        try {
            repo.delete(attribute);
            return ResponseEntity.noContent().build();
        } catch (DataIntegrityViolationException exception) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(error("This attribute is still referenced by product data and cannot be deleted."));
        }
    }

    private static void apply(SubcategoryVariantAttribute attribute, VariantAttributeRequest request) {
        attribute.setAttributeCode(request.attributeCode().trim());
        attribute.setAttributeName(request.attributeName().trim());
        attribute.setInputType(request.inputType());
        attribute.setRequired(Boolean.TRUE.equals(request.required()));
        attribute.setDisplayOrder(request.displayOrder() == null ? 0 : request.displayOrder());
        attribute.setActive(request.active() == null || request.active());
    }

    private static VariantAttributeResponse toResponse(SubcategoryVariantAttribute attribute) {
        return new VariantAttributeResponse(
            attribute.getId(),
            attribute.getAttributeCode(),
            attribute.getAttributeName(),
            attribute.getInputType(),
            attribute.getRequired(),
            attribute.getDisplayOrder(),
            attribute.getActive()
        );
    }

    private static Map<String, String> error(String message) {
        Map<String, String> result = new LinkedHashMap<>();
        result.put("message", message);
        return result;
    }

    public record VariantAttributeRequest(
        @NotBlank @Size(max = 80) @Pattern(regexp = "[a-z0-9][a-z0-9_-]*") String attributeCode,
        @NotBlank @Size(max = 120) String attributeName,
        @NotBlank @Pattern(regexp = "SELECT|COLOR|TEXT|NUMBER") String inputType,
        Boolean required,
        @Min(0) Integer displayOrder,
        Boolean active
    ) {}

    public record VariantAttributeResponse(
        Long id,
        String attributeCode,
        String attributeName,
        String inputType,
        Boolean required,
        Integer displayOrder,
        Boolean active
    ) {}
}
