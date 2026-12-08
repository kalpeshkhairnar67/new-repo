package com.laviab.backend.controller.customer;
import com.laviab.backend.dto.request.CreateTicketRequest;
import com.laviab.backend.service.support.ConversationService;
import com.laviab.backend.service.support.TicketService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.*;
@RestController
@RequestMapping("/api/support/tickets")
public class CustomerTicketController {
 private final ConversationService conversations; private final TicketService tickets;
 public CustomerTicketController(ConversationService conversations,TicketService tickets){this.conversations=conversations;this.tickets=tickets;}
 @GetMapping public List<Map<String,Object>> list(Authentication auth){return tickets.customerTickets(conversations.userId(auth.getName()));}
 @GetMapping("/{ticketNumber}") public Map<String,Object> detail(Authentication auth,@PathVariable String ticketNumber){return tickets.customerTicket(ticketNumber,conversations.userId(auth.getName()));}
 @PostMapping
 @ResponseStatus(HttpStatus.CREATED)
 public Map<String,Object> create(Authentication auth, @Valid @RequestBody CreateTicketRequest request){
     return tickets.createTicket(conversations.userId(auth.getName()), request);
 }
}
