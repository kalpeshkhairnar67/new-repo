package com.laviab.backend.controller.customer;
import com.laviab.backend.dto.request.SendMessageRequest;
import com.laviab.backend.service.support.ConversationService;
import com.laviab.backend.service.support.MessageService;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import jakarta.validation.Valid;
import java.util.*;
@RestController
@RequestMapping("/api/support/conversations/{id}/messages")
public class CustomerMessageController {
 private final ConversationService conversations; private final MessageService messages;
 public CustomerMessageController(ConversationService conversations,MessageService messages){this.conversations=conversations;this.messages=messages;}
 @GetMapping public List<Map<String,Object>> history(Authentication auth,@PathVariable long id){return messages.customerHistory(id,conversations.userId(auth.getName()));}
 @PostMapping public Map<String,Object> send(Authentication auth,@PathVariable long id,@Valid @RequestBody SendMessageRequest request){if(Boolean.TRUE.equals(request.internal())) throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.BAD_REQUEST,"Customers cannot send internal notes"); return messages.customerSend(id,conversations.userId(auth.getName()),request);}
}
