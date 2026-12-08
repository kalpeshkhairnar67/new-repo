package com.laviab.backend.controller.admin;
import org.springframework.http.*; import org.springframework.jdbc.core.JdbcTemplate; import org.springframework.web.bind.annotation.*; import java.util.*;
@RestController @RequestMapping("/api/admin/catalogue/homepage-placements")
public class HomepagePlacementController {
 private final JdbcTemplate jdbc; public HomepagePlacementController(JdbcTemplate j){jdbc=j;}
 @GetMapping public List<Map<String,Object>> list(){return jdbc.queryForList("SELECT h.*,p.name product_name,(SELECT pi.image_url FROM product_images pi WHERE pi.product_id=p.id AND pi.image_type='MAIN' ORDER BY pi.display_order LIMIT 1) image_url FROM homepage_product_placements h JOIN products p ON p.id=h.product_id ORDER BY h.section_type,h.display_order,h.id");}
 @GetMapping("/config/{section}") public Map<String,Object> config(@PathVariable String section){List<Map<String,Object>> rows=jdbc.queryForList("SELECT * FROM homepage_section_configs WHERE section_type=?",section.toUpperCase());return rows.isEmpty()?Map.of("section_type",section.toUpperCase(),"is_active",true):rows.get(0);}
 @PutMapping("/config/{section}") public ResponseEntity<Void> saveConfig(@PathVariable String section,@RequestBody Map<String,Object>b){jdbc.update("INSERT INTO homepage_section_configs(section_type,display_title,display_subtitle,badge_text,start_at,end_at,is_active) VALUES(?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE display_title=VALUES(display_title),display_subtitle=VALUES(display_subtitle),badge_text=VALUES(badge_text),start_at=VALUES(start_at),end_at=VALUES(end_at),is_active=VALUES(is_active)",section.toUpperCase(),s(b.get("displayTitle")),s(b.get("displaySubtitle")),s(b.get("badgeText")),date(b.get("startAt")),date(b.get("endAt")),b.get("active")==null||Boolean.parseBoolean(String.valueOf(b.get("active"))));return ResponseEntity.noContent().build();}
 @PostMapping public ResponseEntity<?> create(@RequestBody Map<String,Object>b){
    if(b.get("productId")==null||s(b.get("sectionType")).isBlank()) return ResponseEntity.badRequest().body(Map.of("message","Product and section are required"));
    jdbc.update("INSERT INTO homepage_product_placements(product_id,section_type,display_title,display_subtitle,badge_text,display_order,is_active,start_at,end_at) " +
            "VALUES(?,?,?,?,?,?,?,?,?) " +
            "ON DUPLICATE KEY UPDATE display_order=VALUES(display_order), is_active=VALUES(is_active)",
            b.get("productId"),s(b.get("sectionType")),s(b.get("displayTitle")),s(b.get("displaySubtitle")),s(b.get("badgeText")),b.getOrDefault("displayOrder",0),b.get("active")==null||Boolean.parseBoolean(String.valueOf(b.get("active"))),date(b.get("startAt")),date(b.get("endAt")));
    return ResponseEntity.status(201).build();
 }
 @PutMapping("/reorder") public ResponseEntity<Void> reorder(@RequestBody List<Map<String,Object>> items){
    for(Map<String,Object> item : items){
        if(item.get("id")!=null && item.get("displayOrder")!=null){
            jdbc.update("UPDATE homepage_product_placements SET display_order=? WHERE id=?", item.get("displayOrder"), item.get("id"));
        }
    }
    return ResponseEntity.noContent().build();
 }
 @DeleteMapping("/{id}") public ResponseEntity<Void> delete(@PathVariable Long id){jdbc.update("DELETE FROM homepage_product_placements WHERE id=?",id);return ResponseEntity.noContent().build();}
 private static String s(Object v){return v==null?"":String.valueOf(v).trim();} private static Object date(Object v){String x=s(v);return x.isBlank()?null:x;}
}
