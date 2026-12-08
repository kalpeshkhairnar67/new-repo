package com.laviab.backend.controller.admin;

import com.laviab.backend.service.storage.FileStorageService;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/catalogue/products/images")
public class ProductImageController {
    private final FileStorageService storage;

    public ProductImageController(FileStorageService storage) {
        this.storage = storage;
    }

    @PostMapping
    public ResponseEntity<Map<String, String>> upload(@RequestParam("file") MultipartFile file) {
        if (file.isEmpty() || file.getSize() > 5 * 1024 * 1024)
            return ResponseEntity.badRequest().body(Map.of("message", "Image must be between 1 byte and 5 MB"));
        String ext = switch (file.getContentType() == null ? "" : file.getContentType()) {
            case "image/jpeg" -> "jpg";
            case "image/png" -> "png";
            case "image/webp" -> "webp";
            default -> null;
        };
        if (ext == null)
            return ResponseEntity.badRequest().body(Map.of("message", "Only JPG, PNG or WEBP images are allowed"));
        try {
           String path = storage.store(
        "products",
        "product",
        file.getBytes(),
        ext
);

return ResponseEntity.status(HttpStatus.CREATED)
        .body(Map.of("url", "/uploads/" + path));
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("message", "Could not store product image"));
        }
    }
}
