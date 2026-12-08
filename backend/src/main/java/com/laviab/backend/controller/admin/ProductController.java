package com.laviab.backend.controller.admin;
import com.laviab.backend.dto.request.ProductRequest;
import com.laviab.backend.dto.response.ProductResponse;
import com.laviab.backend.service.catalogue.ProductService;
import jakarta.validation.Valid;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.List;
@RestController @RequestMapping("/api/admin/catalogue/products")
public class ProductController {
 private final ProductService service;
 public ProductController(ProductService s){service=s;}
 @GetMapping public List<ProductResponse> list(){return service.list();}
 @GetMapping("/paged") public org.springframework.data.domain.Page<ProductResponse> listPaged(
         @RequestParam(required = false) Boolean active,
         @RequestParam(required = false) String q,
         org.springframework.data.domain.Pageable pageable) {
     return service.listPaged(active, q, pageable.getPageNumber(), pageable.getPageSize());
 }
 @GetMapping("/{id}") public ProductResponse get(@PathVariable Long id){return service.get(id);}
 @PostMapping public ResponseEntity<ProductResponse> create(@Valid @RequestBody ProductRequest r){return ResponseEntity.status(HttpStatus.CREATED).body(service.create(r));}
 @PutMapping("/{id}") public ProductResponse update(@PathVariable Long id,@Valid @RequestBody ProductRequest r){return service.update(id,r);}
 @DeleteMapping("/{id}") public ResponseEntity<Void> delete(@PathVariable Long id){service.delete(id);return ResponseEntity.noContent().build();}
}
