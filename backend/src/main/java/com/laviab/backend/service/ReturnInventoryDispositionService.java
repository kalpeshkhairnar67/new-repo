
package com.laviab.backend.service;

import com.laviab.backend.entity.ReturnInspection;
import com.laviab.backend.entity.ReturnInspectionItem;
import com.laviab.backend.entity.ReturnRequestItem;
import com.laviab.backend.enums.ReturnCondition;
import com.laviab.backend.enums.ReturnDisposition;
import com.laviab.backend.enums.ReturnResolutionType;
import com.laviab.backend.repository.ReturnInspectionItemRepository;
import com.laviab.backend.repository.ReturnInspectionRepository;
import com.laviab.backend.repository.ReturnRequestItemRepository;
import com.laviab.backend.service.catalogue.InventoryLogService;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class ReturnInventoryDispositionService {

    private final ReturnInspectionRepository inspectionRepository;
    private final ReturnInspectionItemRepository inspectionItemRepository;
    private final ReturnRequestItemRepository returnItemRepository;
    private final InventoryLogService inventoryLogService;
    private final JdbcTemplate jdbcTemplate;

    public ReturnInventoryDispositionService(
            ReturnInspectionRepository inspectionRepository,
            ReturnInspectionItemRepository inspectionItemRepository,
            ReturnRequestItemRepository returnItemRepository,
            InventoryLogService inventoryLogService,
            JdbcTemplate jdbcTemplate
    ) {
        this.inspectionRepository = inspectionRepository;
        this.inspectionItemRepository = inspectionItemRepository;
        this.returnItemRepository = returnItemRepository;
        this.inventoryLogService = inventoryLogService;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Transactional
    public void applyInspectionDisposition(Long inspectionId) {

        ReturnInspection inspection =
                inspectionRepository.findByIdForUpdate(inspectionId)
                        .orElseThrow(() -> notFound(
                                "Return inspection not found"
                        ));

        if (!"PASSED".equals(inspection.getInspectionStatus())
                && !"PARTIALLY_PASSED".equals(
                        inspection.getInspectionStatus())) {
            throw conflict(
                    "Inspection must be passed or partially passed before inventory disposition"
            );
        }

        List<ReturnInspectionItem> items =
                inspectionItemRepository
                        .findByInspection_IdOrderByIdAsc(inspectionId);

        if (items.isEmpty()) {
            throw conflict("Inspection has no items");
        }

        for (ReturnInspectionItem item : items) {
            applyItemDisposition(item);
        }
    }

    private void applyItemDisposition(ReturnInspectionItem inspectionItem) {

        ReturnDisposition disposition =
                inspectionItem.getDisposition();

        if (disposition == null
                || disposition == ReturnDisposition.PENDING) {
            throw conflict(
                    "Every inspected item must have a final disposition"
            );
        }

        if (disposition == ReturnDisposition.RESTOCK) {

            if (inspectionItem.getConditionReceived()
                    != ReturnCondition.SEALED) {
                throw conflict(
                        "Only sealed items can be returned to sellable stock"
                );
            }

            int quantity = inspectionItem.getAcceptedQuantity();

            if (quantity <= 0) {
                throw conflict(
                        "RESTOCK requires an accepted quantity greater than zero"
                );
            }

            restockOnce(inspectionItem, quantity);
        }

        /*
         * QUARANTINE, DAMAGED and REJECT deliberately do not
         * increase products.stock_quantity or variant stock.
         *
         * Their disposition remains recorded in the inspection item.
         */
        ReturnRequestItem requestItem =
                inspectionItem.getReturnRequestItem();

        String targetStatus;
        if (inspectionItem.getAcceptedQuantity() <= 0) {
            targetStatus = "INSPECTION_FAILED";
        } else if (requestItem.getResolutionType()
                == ReturnResolutionType.REPLACEMENT) {
            targetStatus = "REPLACEMENT_PENDING";
        } else {
            targetStatus = "REFUND_PENDING";
        }

        if (!targetStatus.equals(requestItem.getItemStatus())) {
            requestItem.setItemStatus(targetStatus);
            returnItemRepository.save(requestItem);
        }
    }

    private void restockOnce(
            ReturnInspectionItem inspectionItem,
            int quantity
    ) {
        Long inspectionItemId = inspectionItem.getId();

        String reason =
                "return-inspection-item:" + inspectionItemId;

        Integer existingLogCount = jdbcTemplate.queryForObject(
                """
                SELECT COUNT(*)
                FROM product_inventory_logs
                WHERE action_type = 'RETURN_RESTOCK'
                  AND reason = ?
                """,
                Integer.class,
                reason
        );

        if (existingLogCount != null && existingLogCount > 0) {
            return;
        }

        ReturnRequestItem returnItem =
                inspectionItem.getReturnRequestItem();

        Long productId = returnItem.getOrderItem()
                .getProduct()
                .getId();

        Long variantId =
                returnItem.getOrderItem().getVariantId();

        Long originalOrderId = returnItem.getReturnRequest()
                .getOrder()
                .getId();

        if (variantId != null) {
            restockVariant(
                    productId,
                    variantId,
                    originalOrderId,
                    quantity,
                    reason
            );
        } else {
            restockProduct(
                    productId,
                    originalOrderId,
                    quantity,
                    reason
            );
        }
    }

    private void restockProduct(
            Long productId,
            Long orderId,
            int quantity,
            String reason
    ) {
        Integer before = jdbcTemplate.queryForObject(
                """
                SELECT stock_quantity
                FROM products
                WHERE id = ?
                FOR UPDATE
                """,
                Integer.class,
                productId
        );

        if (before == null) {
            throw notFound("Product inventory record not found");
        }

        int after = before + quantity;

        int updated = jdbcTemplate.update(
                """
                UPDATE products
                SET stock_quantity = ?
                WHERE id = ?
                """,
                after,
                productId
        );

        if (updated != 1) {
            throw conflict("Could not update product inventory");
        }

        inventoryLogService.logStockChange(
                productId,
                null,
                orderId,
                quantity,
                before,
                after,
                "RETURN_RESTOCK",
                reason
        );
    }

    private void restockVariant(
            Long productId,
            Long variantId,
            Long orderId,
            int quantity,
            String reason
    ) {
        Integer before = jdbcTemplate.queryForObject(
                """
                SELECT stock_quantity
                FROM product_variants
                WHERE id = ?
                  AND product_id = ?
                FOR UPDATE
                """,
                Integer.class,
                variantId,
                productId
        );

        if (before == null) {
            throw notFound("Product variant inventory record not found");
        }

        int after = before + quantity;

        int updated = jdbcTemplate.update(
                """
                UPDATE product_variants
                SET stock_quantity = ?
                WHERE id = ?
                  AND product_id = ?
                """,
                after,
                variantId,
                productId
        );

        if (updated != 1) {
            throw conflict("Could not update variant inventory");
        }

        inventoryLogService.logStockChange(
                productId,
                variantId,
                orderId,
                quantity,
                before,
                after,
                "RETURN_RESTOCK",
                reason
        );
    }

    private ResponseStatusException notFound(String message) {
        return new ResponseStatusException(
                HttpStatus.NOT_FOUND, message
        );
    }

    private ResponseStatusException conflict(String message) {
        return new ResponseStatusException(
                HttpStatus.CONFLICT, message
        );
    }
}
