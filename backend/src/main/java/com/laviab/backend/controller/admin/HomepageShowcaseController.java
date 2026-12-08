package com.laviab.backend.controller.admin;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.*;
import java.util.*;

@RestController
@RequestMapping("/api/admin/homepage-showcase")
public class HomepageShowcaseController {
  private final JdbcTemplate jdbc;

  public HomepageShowcaseController(JdbcTemplate jdbc) {
    this.jdbc = jdbc;
    this.jdbc.execute("""
      CREATE TABLE IF NOT EXISTS homepage_showcase (
        id BIGINT AUTO_INCREMENT PRIMARY KEY,
        badge_text VARCHAR(100),
        eyebrow VARCHAR(150),
        title VARCHAR(255) NOT NULL,
        subtitle VARCHAR(500),
        video_url VARCHAR(500),
        poster_url VARCHAR(500),
        link_to VARCHAR(255),
        display_order INT DEFAULT 1,
        is_active BOOLEAN DEFAULT TRUE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    """);
    this.jdbc.execute("""
      CREATE TABLE IF NOT EXISTS homepage_showcase_products (
        showcase_id BIGINT NOT NULL,
        product_id BIGINT NOT NULL,
        display_order INT DEFAULT 1,
        PRIMARY KEY (showcase_id, product_id)
      )
    """);
  }

  @GetMapping
  public List<Map<String, Object>> list() {
    return jdbc.queryForList("SELECT * FROM homepage_showcase ORDER BY display_order, id");
  }

  @PostMapping
  public Map<String, Object> create(@RequestBody Map<String, Object> body) {
    jdbc.update(
      "INSERT INTO homepage_showcase (badge_text, eyebrow, title, subtitle, video_url, poster_url, link_to, display_order, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      body.getOrDefault("badgeText", "Trending now"),
      body.getOrDefault("eyebrow", ""),
      body.get("title"),
      body.getOrDefault("subtitle", ""),
      body.getOrDefault("videoUrl", ""),
      body.getOrDefault("posterUrl", ""),
      body.getOrDefault("linkTo", "/products"),
      body.getOrDefault("displayOrder", 1),
      body.getOrDefault("active", true)
    );
    return Map.of("ok", true);
  }

  @PutMapping("/{id}")
  public Map<String, Object> update(@PathVariable Long id, @RequestBody Map<String, Object> body) {
    jdbc.update(
      "UPDATE homepage_showcase SET badge_text=?, eyebrow=?, title=?, subtitle=?, video_url=?, poster_url=?, link_to=?, display_order=?, is_active=? WHERE id=?",
      body.getOrDefault("badgeText", "Trending now"),
      body.getOrDefault("eyebrow", ""),
      body.get("title"),
      body.getOrDefault("subtitle", ""),
      body.getOrDefault("videoUrl", ""),
      body.getOrDefault("posterUrl", ""),
      body.getOrDefault("linkTo", "/products"),
      body.getOrDefault("displayOrder", 1),
      body.getOrDefault("active", true),
      id
    );
    return Map.of("ok", true);
  }

  @DeleteMapping("/{id}")
  public Map<String, Object> delete(@PathVariable Long id) {
    jdbc.update("DELETE FROM homepage_showcase_products WHERE showcase_id=?", id);
    jdbc.update("DELETE FROM homepage_showcase WHERE id=?", id);
    return Map.of("ok", true);
  }

  @GetMapping("/{id}/products")
  public List<Long> getProducts(@PathVariable Long id) {
    return jdbc.queryForList(
      "SELECT product_id FROM homepage_showcase_products WHERE showcase_id=? ORDER BY display_order, product_id",
      Long.class,
      id
    );
  }

  @PutMapping("/{id}/products")
  public Map<String, Object> saveProducts(@PathVariable Long id, @RequestBody Map<String, List<Long>> body) {
    jdbc.update("DELETE FROM homepage_showcase_products WHERE showcase_id=?", id);
    List<Long> ids = body.getOrDefault("productIds", List.of());
    for (int i = 0; i < ids.size(); i++) {
      jdbc.update(
        "INSERT INTO homepage_showcase_products (showcase_id, product_id, display_order) VALUES (?, ?, ?)",
        id, ids.get(i), i + 1
      );
    }
    return Map.of("ok", true);
  }

  @PostMapping("/video")
  public Map<String, String> uploadVideo(@RequestParam("file") MultipartFile file) throws IOException {
    Path dir = Paths.get("uploads", "videos");
    Files.createDirectories(dir);
    String orig = Optional.ofNullable(file.getOriginalFilename()).orElse("video.mp4");
    String ext = orig.contains(".") ? orig.substring(orig.lastIndexOf('.')) : ".mp4";
    String name = "showcase-" + UUID.randomUUID() + ext;
    Path target = dir.resolve(name);
    Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
    return Map.of("url", "/uploads/videos/" + name);
  }
}
