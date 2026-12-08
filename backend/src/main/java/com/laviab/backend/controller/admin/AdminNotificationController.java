package com.laviab.backend.controller.admin;
import com.laviab.backend.entity.Notification;
import com.laviab.backend.repository.NotificationRepository;
import com.laviab.backend.repository.UserRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import java.security.Principal;
import java.util.*;
@RestController @RequestMapping("/api/admin/notifications")
public class AdminNotificationController {
 private final NotificationRepository notifications; private final UserRepository users;
 public AdminNotificationController(NotificationRepository n,UserRepository u){notifications=n;users=u;}
 @GetMapping public List<Map<String,Object>> list(Principal p){Long uid=users.findByEmail(p.getName()).orElseThrow().getId(); return notifications.findForUser(uid).stream().map(this::out).toList();}
 @PostMapping("/read-all") @Transactional public ResponseEntity<Void> readAll(Principal p){notifications.markAllRead(users.findByEmail(p.getName()).orElseThrow().getId()); return ResponseEntity.noContent().build();}
 @PostMapping("/{id}/read") @Transactional public ResponseEntity<Void> read(@PathVariable Long id){notifications.findById(id).ifPresent(n->{n.setRead(true);notifications.save(n);}); return ResponseEntity.noContent().build();}
 private Map<String,Object> out(Notification n){return new LinkedHashMap<>(Map.of("id",n.getId(),"type",n.getType(),"title",n.getTitle(),"message",n.getMessage(),"targetUrl",n.getTargetUrl()==null?"":n.getTargetUrl(),"read",n.isRead(),"createdAt",n.getCreatedAt().toString()));}
}
