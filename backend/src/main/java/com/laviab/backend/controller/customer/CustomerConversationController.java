package com.laviab.backend.controller.customer;
import com.laviab.backend.dto.request.CreateConversationRequest;
import com.laviab.backend.service.support.ConversationService;
import com.laviab.backend.service.support.TicketService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;
import java.util.*;
@RestController
@RequestMapping("/api/support/conversations")
public class CustomerConversationController {
 private final ConversationService conversations; private final TicketService tickets;
 public CustomerConversationController(ConversationService conversations,TicketService tickets){this.conversations=conversations;this.tickets=tickets;}
 @PostMapping public Map<String,Object> create(Authentication auth,@Valid @RequestBody CreateConversationRequest request){return conversations.create(conversations.userId(auth.getName()),request);}
 @GetMapping public List<Map<String,Object>> history(Authentication auth){return conversations.customerHistory(conversations.userId(auth.getName()));}
 @GetMapping("/{id}") public Map<String,Object> detail(Authentication auth,@PathVariable long id){return conversations.customerDetail(id,conversations.userId(auth.getName()));}
 @PostMapping("/{id}/escalate") public Map<String,Object> escalate(Authentication auth,@PathVariable long id){return tickets.escalate(id,conversations.userId(auth.getName()));}
}
