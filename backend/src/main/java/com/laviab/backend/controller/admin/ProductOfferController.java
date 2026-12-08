package com.laviab.backend.controller.admin;
import org.springframework.http.*; import org.springframework.jdbc.core.JdbcTemplate; import org.springframework.web.bind.annotation.*; import java.util.*;
@RestController @RequestMapping("/api/admin/catalogue/offers")
public class ProductOfferController {
 private final JdbcTemplate jdbc; public ProductOfferController(JdbcTemplate jdbc){this.jdbc=jdbc;}
 @GetMapping public List<Map<String,Object>> list(){return jdbc.queryForList("SELECT o.*,p.name product_name,v.variant_name FROM product_offers o JOIN products p ON p.id=o.product_id LEFT JOIN product_variants v ON v.id=o.variant_id ORDER BY o.created_at DESC");}
 @PostMapping public ResponseEntity<?> create(@RequestBody Map<String,Object> b){return save(null,b);}
 @PostMapping("/bulk") public ResponseEntity<?> createBulk(@RequestBody Map<String,Object> b){
  Object rawTargets=b.get("targets");
  if(rawTargets instanceof List<?> targets && !targets.isEmpty()){
   for(Object item:targets){
    if(!(item instanceof Map<?,?> m)) continue;
    Map<String,Object> copy=new HashMap<>(b);
    copy.put("productId",m.get("productId"));
    copy.put("variantId",m.get("variantId"));
    save(null,copy);
   }
   return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("message","Offers saved","count",targets.size()));
  }
  Object raw=b.get("productIds");
  if(!(raw instanceof List<?> ids)||ids.isEmpty()) return ResponseEntity.badRequest().body(Map.of("message","Select at least one product"));
  for(Object productId:ids){Map<String,Object> copy=new HashMap<>(b);copy.put("productId",productId);save(null,copy);}
  return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("message","Offers saved","count",ids.size()));
 }
 @PutMapping("/{id}") public ResponseEntity<?> update(@PathVariable Long id,@RequestBody Map<String,Object> b){return save(id,b);}
 @DeleteMapping("/{id}") public ResponseEntity<Void> delete(@PathVariable Long id){jdbc.update("DELETE FROM product_offers WHERE id=?",id);return ResponseEntity.noContent().build();}
 @PatchMapping("/{id}/active") public ResponseEntity<Void> active(@PathVariable Long id,@RequestBody Map<String,Object> b){jdbc.update("UPDATE product_offers SET is_active=? WHERE id=?",Boolean.parseBoolean(String.valueOf(b.getOrDefault("active",true))),id);return ResponseEntity.noContent().build();}
 private ResponseEntity<?> save(Long id,Map<String,Object>b){String name=s(b.get("offerName")),type=s(b.get("discountType")); if(name.isBlank()||type.isBlank()||b.get("productId")==null||b.get("discountValue")==null)return ResponseEntity.badRequest().body(Map.of("message","Product, offer name, type and discount are required")); String sql=id==null?"INSERT INTO product_offers(product_id,variant_id,offer_name,discount_type,discount_value,badge_text,start_at,end_at,is_active) VALUES(?,?,?,?,?,?,?,?,?)":"UPDATE product_offers SET product_id=?,variant_id=?,offer_name=?,discount_type=?,discount_value=?,badge_text=?,start_at=?,end_at=?,is_active=? WHERE id=?"; Object[] a={b.get("productId"),b.get("variantId"),name,type,b.get("discountValue"),s(b.get("badgeText")),date(b.get("startAt")),date(b.get("endAt")),b.get("active")==null||Boolean.parseBoolean(String.valueOf(b.get("active")))}; jdbc.update(sql,id==null?a:new Object[]{a[0],a[1],a[2],a[3],a[4],a[5],a[6],a[7],a[8],id}); return ResponseEntity.status(id==null?201:200).body(Map.of("message","Offer saved"));}
 private static Object date(Object v){String x=s(v);return x.isBlank()?null:x;}
 private static String s(Object v){return v==null?"":String.valueOf(v).trim();}
}
