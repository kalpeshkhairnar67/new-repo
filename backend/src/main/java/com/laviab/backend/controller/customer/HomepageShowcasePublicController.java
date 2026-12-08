package com.laviab.backend.controller.customer;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/store/homepage-showcase")
public class HomepageShowcasePublicController {
  private final JdbcTemplate jdbc;

  public HomepageShowcasePublicController(JdbcTemplate jdbc) {
    this.jdbc = jdbc;
  }

  @GetMapping
  public List<Map<String, Object>> active() {
    try {
      return jdbc.queryForList("SELECT * FROM homepage_showcase WHERE is_active=true ORDER BY display_order, id");
    } catch (Exception e) {
      return List.of();
    }
  }

  @GetMapping("/{id}/products")
  public List<Map<String, Object>> products(@PathVariable Long id) {
    try {
      return jdbc.queryForList(
        "SELECT product_id AS id FROM homepage_showcase_products WHERE showcase_id=? ORDER BY display_order, product_id",
        id
      );
    } catch (Exception e) {
      return List.of();
    }
  }
}
