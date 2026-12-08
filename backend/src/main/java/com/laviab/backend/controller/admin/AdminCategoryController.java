package com.laviab.backend.controller.admin;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/catalogue/categories")
public class AdminCategoryController {
    private final JdbcTemplate jdbc;

    public AdminCategoryController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @GetMapping
    public List<Map<String, Object>> list() {
        return jdbc.queryForList(
                "SELECT id, name, slug, description, image_url, display_order, is_active, created_at, updated_at " +
                "FROM categories ORDER BY display_order, name");
    }

    @GetMapping("/{categoryId}/subcategories")
    public List<Map<String, Object>> subcategories(@PathVariable Long categoryId) {
        return jdbc.queryForList(
                "SELECT id, category_id, name, slug, description, display_order, is_active " +
                "FROM subcategories WHERE category_id=? AND is_active=true ORDER BY display_order, name",
                categoryId);
    }

    @PostMapping
    public ResponseEntity<Map<String, Object>> create(@RequestBody Map<String, Object> body) {
        String name = text(body.get("name"));
        if (name.isBlank()) return ResponseEntity.badRequest().body(error("Category name is required"));

        String slug = slug(text(body.get("slug")).isBlank() ? name : text(body.get("slug")));
        String description = text(body.get("description"));
        int displayOrder = integer(body.get("displayOrder"));
        boolean active = body.get("isActive") == null || Boolean.parseBoolean(String.valueOf(body.get("isActive")));

        jdbc.update("INSERT INTO categories (name, slug, description, image_url, display_order, is_active) VALUES (?, ?, ?, ?, ?, ?)",
                name, slug, description.isBlank() ? null : description, text(body.get("imageUrl")), displayOrder, active);
        Long id = jdbc.queryForObject("SELECT id FROM categories WHERE slug=?", Long.class, slug);
        return ResponseEntity.status(HttpStatus.CREATED).body(find(id));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        if (!exists(id)) return ResponseEntity.notFound().build();
        String name = text(body.get("name"));
        if (name.isBlank()) return ResponseEntity.badRequest().body(error("Category name is required"));
        String slug = slug(text(body.get("slug")).isBlank() ? name : text(body.get("slug")));
        jdbc.update("UPDATE categories SET name=?, slug=?, description=?, image_url=?, display_order=?, is_active=? WHERE id=?",
                name, slug, text(body.get("description")), text(body.get("imageUrl")), integer(body.get("displayOrder")),
                body.get("isActive") == null || Boolean.parseBoolean(String.valueOf(body.get("isActive"))), id);
        return ResponseEntity.ok(find(id));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id) {
        if (!exists(id)) return ResponseEntity.notFound().build();
        Integer products = jdbc.queryForObject("SELECT COUNT(*) FROM products WHERE category_id=?", Integer.class, id);
        if (products != null && products > 0) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(error("Category cannot be deleted while products use it"));
        }
        jdbc.update("DELETE FROM categories WHERE id=?", id);
        return ResponseEntity.noContent().build();
    }

    private boolean exists(Long id) {
        Integer count = jdbc.queryForObject("SELECT COUNT(*) FROM categories WHERE id=?", Integer.class, id);
        return count != null && count > 0;
    }

    private Map<String, Object> find(Long id) {
        return jdbc.queryForMap("SELECT id, name, slug, description, image_url, display_order, is_active, created_at, updated_at FROM categories WHERE id=?", id);
    }

    private static String text(Object value) { return value == null ? "" : String.valueOf(value).trim(); }
    private static int integer(Object value) {
        try { return Math.max(0, Integer.parseInt(text(value))); } catch (Exception ignored) { return 0; }
    }
    private static String slug(String value) {
        String result = value.toLowerCase().replaceAll("[^a-z0-9]+", "-").replaceAll("^-|-$", "");
        return result.isBlank() ? "category" : result;
    }
    private static Map<String, Object> error(String message) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("message", message);
        return result;
    }
}
