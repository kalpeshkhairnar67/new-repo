package com.laviab.backend.service.support;

import com.laviab.backend.dto.request.CreateRefundAllocationRequest;
import com.laviab.backend.dto.request.CreateReplacementRequest;
import com.laviab.backend.dto.response.OrderResponse;
import com.laviab.backend.dto.response.RefundAllocationResponse;
import com.laviab.backend.dto.response.ReplacementResponse;
import com.laviab.backend.entity.Order;
import com.laviab.backend.entity.OrderItem;
import com.laviab.backend.entity.ReturnPickup;
import com.laviab.backend.entity.ReturnRequest;
import com.laviab.backend.entity.ReturnRequestItem;
import com.laviab.backend.entity.SupportTicket;
import com.laviab.backend.enums.DeliveryProviderType;
import com.laviab.backend.enums.ReturnCondition;
import com.laviab.backend.enums.ReturnResolutionType;
import com.laviab.backend.repository.OrderItemRepository;
import com.laviab.backend.repository.OrderRepository;
import com.laviab.backend.repository.ReturnPickupRepository;
import com.laviab.backend.repository.ReturnRequestItemRepository;
import com.laviab.backend.repository.ReturnRequestRepository;
import com.laviab.backend.repository.SupportTicketRepository;
import com.laviab.backend.service.admin.RefundAllocationService;
import com.laviab.backend.service.admin.ReplacementService;
import com.laviab.backend.service.customer.OrderQueryService;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

@Service
public class SupportExceptionResolutionService {

    public record ExceptionActionRequest(
            String actionType,
            String orderNumber,
            Long orderItemId,
            Integer quantity,
            String refundDestination,
            String reasonCode,
            String note,
            Boolean resolveTicket
    ) {
    }

    private final SupportTicketRepository ticketRepository;
    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final ReturnRequestRepository returnRequestRepository;
    private final ReturnRequestItemRepository returnRequestItemRepository;
    private final ReturnPickupRepository returnPickupRepository;
    private final OrderQueryService orderQueryService;
    private final RefundAllocationService refundAllocationService;
    private final ReplacementService replacementService;
    private final TicketService ticketService;
    private final ConversationService conversationService;
    private final JdbcTemplate jdbc;

    public SupportExceptionResolutionService(
            SupportTicketRepository ticketRepository,
            OrderRepository orderRepository,
            OrderItemRepository orderItemRepository,
            ReturnRequestRepository returnRequestRepository,
            ReturnRequestItemRepository returnRequestItemRepository,
            ReturnPickupRepository returnPickupRepository,
            OrderQueryService orderQueryService,
            RefundAllocationService refundAllocationService,
            ReplacementService replacementService,
            TicketService ticketService,
            ConversationService conversationService,
            JdbcTemplate jdbc
    ) {
        this.ticketRepository = ticketRepository;
        this.orderRepository = orderRepository;
        this.orderItemRepository = orderItemRepository;
        this.returnRequestRepository = returnRequestRepository;
        this.returnRequestItemRepository = returnRequestItemRepository;
        this.returnPickupRepository = returnPickupRepository;
        this.orderQueryService = orderQueryService;
        this.refundAllocationService = refundAllocationService;
        this.replacementService = replacementService;
        this.ticketService = ticketService;
        this.conversationService = conversationService;
        this.jdbc = jdbc;
    }

    @Transactional(readOnly = true)
    public List<OrderResponse> getCustomerOrdersForTicket(String ticketNumber) {
        SupportTicket ticket = ticketRepository.findByTicketNumber(ticketNumber)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Support ticket not found"
                ));

        Integer alreadyExecuted = jdbc.queryForObject(
                "SELECT COUNT(*) FROM support_ticket_events WHERE ticket_id=? AND note LIKE 'Support exception %'",
                Integer.class,
                ticket.getId()
        );
        if (alreadyExecuted != null && alreadyExecuted > 0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "An order exception action has already been executed for this ticket"
            );
        }

        return orderRepository.findByUserIdOrderByCreatedAtDesc(ticket.getCustomerId())
                .stream()
                .filter(order -> !"REPLACEMENT".equalsIgnoreCase(order.getOrderType()))
                .map(orderQueryService::toResponse)
                .toList();
    }

    @Transactional
    public Map<String, Object> executeExceptionAction(
            String adminEmail,
            String ticketNumber,
            ExceptionActionRequest request
    ) {
        if (request == null || request.actionType() == null || request.actionType().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "actionType is required");
        }
        if (request.orderNumber() == null || request.orderNumber().isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "orderNumber is required");
        }
        if (request.orderItemId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "orderItemId is required");
        }

        String action = request.actionType().trim().toUpperCase(Locale.ROOT);
        if (!action.equals("REFUND") && !action.equals("RETURN") && !action.equals("REPLACEMENT")) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "actionType must be REFUND, RETURN, or REPLACEMENT"
            );
        }

        SupportTicket ticket = ticketRepository.findByTicketNumber(ticketNumber)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Support ticket not found"
                ));

        Integer alreadyExecuted = jdbc.queryForObject(
                "SELECT COUNT(*) FROM support_ticket_events WHERE ticket_id=? AND note LIKE 'Support exception %'",
                Integer.class,
                ticket.getId()
        );
        if (alreadyExecuted != null && alreadyExecuted > 0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "An order exception action has already been executed for this ticket"
            );
        }

        Order order = orderRepository.findByOrderNumberForUpdate(request.orderNumber().trim())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Order not found"
                ));

        if (order.getUser() == null || !order.getUser().getId().equals(ticket.getCustomerId())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Order does not belong to this ticket's customer"
            );
        }

        if ("REPLACEMENT".equalsIgnoreCase(order.getOrderType())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT, "Replacement orders cannot be refunded, returned, or replaced"
            );
        }

        OrderItem orderItem = orderItemRepository.findByOrderIdOrderByIdAsc(order.getId())
                .stream()
                .filter(item -> item.getId().equals(request.orderItemId()))
                .findFirst()
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.BAD_REQUEST, "Order item does not belong to this order"
                ));

        int quantity = request.quantity() == null ? orderItem.getQuantity() : request.quantity();
        if (quantity <= 0 || quantity > orderItem.getQuantity()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid quantity for order item");
        }

        BigDecimal unitNet = computeUnitNetAmount(orderItem);
        String reasonCode = (request.reasonCode() == null || request.reasonCode().isBlank())
                ? "SUPPORT_EXCEPTION"
                : request.reasonCode().trim();
        String noteText = request.note() == null ? "" : request.note().trim();
        String auditNote = "Support ticket " + ticket.getTicketNumber()
                + " exception (" + action + ")"
                + (noteText.isEmpty() ? "" : ": " + noteText);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("ticketNumber", ticket.getTicketNumber());
        result.put("actionType", action);
        result.put("orderNumber", order.getOrderNumber());
        result.put("orderItemId", orderItem.getId());
        result.put("quantity", quantity);

        String activitySummary;

        if (action.equals("REFUND")) {
            BigDecimal totalRefund = unitNet.multiply(BigDecimal.valueOf(quantity));
            String dest = request.refundDestination() == null
                    ? "ORIGINAL_SOURCE"
                    : request.refundDestination().trim().toUpperCase(Locale.ROOT);

            String refundMode;
            BigDecimal walletAmt = BigDecimal.ZERO;
            BigDecimal razorpayAmt = BigDecimal.ZERO;
            BigDecimal manualAmt = BigDecimal.ZERO;

            boolean isCod = "COD".equalsIgnoreCase(order.getPaymentMethod());
            boolean isWalletOrder = "WALLET".equalsIgnoreCase(order.getPaymentMethod());
            boolean hasRazorpayPayment = order.getRazorpayPaymentId() != null && !order.getRazorpayPaymentId().isBlank();

            if ("WALLET".equals(dest) || "WALLET_ONLY".equals(dest) || isWalletOrder || (isCod && !"MANUAL_PAYOUT".equals(dest))) {
                refundMode = "WALLET_ONLY";
                walletAmt = totalRefund;
            } else if ("MANUAL_PAYOUT".equals(dest) || (isCod && !hasRazorpayPayment)) {
                refundMode = "MANUAL_PAYOUT";
                manualAmt = totalRefund;
            } else if (hasRazorpayPayment) {
                refundMode = "ORIGINAL_SOURCE";
                razorpayAmt = totalRefund;
            } else {
                refundMode = "WALLET_ONLY";
                walletAmt = totalRefund;
            }

            RefundAllocationResponse refund = refundAllocationService.createRefundAllocation(
                    adminEmail,
                    new CreateRefundAllocationRequest(
                            order.getId(),
                            null,
                            null,
                            refundMode,
                            "GOODWILL",
                            totalRefund,
                            walletAmt,
                            razorpayAmt,
                            manualAmt,
                            "SUP-" + ticket.getTicketNumber() + "-" + UUID.randomUUID().toString().substring(0, 8),
                            noteText.isEmpty() ? "Goodwill refund issued via Support Centre" : noteText,
                            auditNote
                    )
            );
            result.put("refundAllocation", refund);
            activitySummary = String.format(
                    "Support exception REFUND issued for %s (qty %d, %s -> ₹%s). %s",
                    order.getOrderNumber(),
                    quantity,
                    refundMode,
                    totalRefund.toPlainString(),
                    noteText
            ).trim();
        } else {
            ReturnResolutionType resolution = action.equals("REPLACEMENT")
                    ? ReturnResolutionType.REPLACEMENT
                    : ReturnResolutionType.REFUND;

            ReturnRequest returnRequest = new ReturnRequest();
            returnRequest.setOrder(order);
            returnRequest.setUser(order.getUser());
            returnRequest.setRequestNumber(
                    "RET-" + UUID.randomUUID().toString().replace("-", "").substring(0, 16).toUpperCase(Locale.ROOT)
            );
            returnRequest.setRequestStatus("APPROVED");
            returnRequest.setPickupStatus("SCHEDULED");
            returnRequest.setApprovedAt(LocalDateTime.now());
            returnRequest.setCustomerNote(noteText.isEmpty() ? null : noteText);
            returnRequest.setAdminNote("Exception " + action + " approved via Support Centre (" + ticket.getTicketNumber() + ")");
            returnRequest.setIdempotencyKey(UUID.randomUUID().toString());
            ReturnRequest savedReturn = returnRequestRepository.save(returnRequest);

            ReturnPickup pickup = new ReturnPickup();
            pickup.setReturnRequest(savedReturn);
            pickup.setProviderType(DeliveryProviderType.INTERNAL);
            pickup.setPickupStatus("SCHEDULED");
            pickup.setScheduledAt(LocalDateTime.now());
            returnPickupRepository.save(pickup);

            ReturnRequestItem returnItem = new ReturnRequestItem();
            returnItem.setReturnRequest(savedReturn);
            returnItem.setOrderItem(orderItem);
            returnItem.setRequestedQuantity(quantity);
            returnItem.setApprovedQuantity(quantity);
            returnItem.setResolutionType(resolution);
            returnItem.setReasonCode(reasonCode);
            returnItem.setCustomerDescription(noteText.isEmpty() ? auditNote : noteText);
            returnItem.setConditionAtRequest(ReturnCondition.UNKNOWN);
            returnItem.setUnitNetPaidAmount(unitNet);
            returnItem.setApprovedRefundAmount(
                    resolution == ReturnResolutionType.REFUND
                            ? unitNet.multiply(BigDecimal.valueOf(quantity))
                            : BigDecimal.ZERO
            );
            returnItem.setItemStatus(
                    resolution == ReturnResolutionType.REPLACEMENT
                            ? "REPLACEMENT_PENDING"
                            : "APPROVED"
            );
            String requestedDestination = "WALLET".equalsIgnoreCase(order.getPaymentMethod())
                    || "WALLET".equalsIgnoreCase(request.refundDestination())
                    || "WALLET_ONLY".equalsIgnoreCase(request.refundDestination())
                    ? "WALLET"
                    : "ORIGINAL_SOURCE";
            returnItem.setRefundDestination(requestedDestination);
            ReturnRequestItem savedItem = returnRequestItemRepository.save(returnItem);

            result.put("returnRequestId", savedReturn.getId());
            result.put("returnRequestNumber", savedReturn.getRequestNumber());

            if (resolution == ReturnResolutionType.REPLACEMENT) {
                if (orderItem.getProduct() == null) {
                    throw new ResponseStatusException(
                            HttpStatus.CONFLICT,
                            "Product reference missing for replacement"
                    );
                }
                ReplacementResponse replacement = replacementService.createReplacement(
                        adminEmail,
                        new CreateReplacementRequest(
                                savedItem.getId(),
                                orderItem.getProduct().getId(),
                                orderItem.getVariantId(),
                                quantity,
                                auditNote
                        )
                );
                savedReturn.setRequestStatus("REPLACEMENT_PENDING");
                returnRequestRepository.save(savedReturn);
                result.put("replacement", replacement);
                activitySummary = String.format(
                        "Support exception REPLACEMENT created (%s) for %s (qty %d). %s",
                        savedReturn.getRequestNumber(),
                        order.getOrderNumber(),
                        quantity,
                        noteText
                ).trim();
            } else {
                activitySummary = String.format(
                        "Support exception RETURN approved (%s) for %s (qty %d, destination %s). %s",
                        savedReturn.getRequestNumber(),
                        order.getOrderNumber(),
                        quantity,
                        requestedDestination,
                        noteText
                ).trim();
            }
        }

        boolean shouldResolve = request.resolveTicket() == null || request.resolveTicket();
        String targetStatus = shouldResolve
                ? "RESOLVED"
                : (ticket.getStatus() == null ? "OPEN" : ticket.getStatus().name());
        ticketService.updateStatus(
                ticket.getTicketNumber(),
                targetStatus,
                activitySummary,
                conversationService.userId(adminEmail)
        );

        result.put("ticketStatus", targetStatus);
        result.put("message", activitySummary);
        return result;
    }

    private BigDecimal computeUnitNetAmount(OrderItem item) {
        if (item.getLineTotal() == null || item.getQuantity() == null || item.getQuantity() <= 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Order item payment details are incomplete");
        }
        return item.getLineTotal().divide(BigDecimal.valueOf(item.getQuantity()), 2, RoundingMode.HALF_UP);
    }
}
