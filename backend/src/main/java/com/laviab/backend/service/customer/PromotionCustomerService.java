package com.laviab.backend.service.customer;

import com.laviab.backend.dto.response.PromotionResponse;
import com.laviab.backend.repository.PromotionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class PromotionCustomerService {

    private final PromotionRepository promotionRepository;

    public PromotionCustomerService(PromotionRepository promotionRepository) {
        this.promotionRepository = promotionRepository;
    }

    @Transactional(readOnly = true)
    public List<PromotionResponse> getActivePromotions() {
        return promotionRepository
                .findActivePromotions(LocalDateTime.now())
                .stream()
                .map(PromotionResponse::new)
                .toList();
    }
}