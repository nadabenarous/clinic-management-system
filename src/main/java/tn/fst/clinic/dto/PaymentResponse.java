package tn.fst.clinic.dto;

import tn.fst.clinic.entity.Payment;
import tn.fst.clinic.enums.PaymentMethod;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record PaymentResponse(Long id, Long factureId, BigDecimal amount, LocalDateTime paymentDate,
                              PaymentMethod method, String reference) {

    public static PaymentResponse from(Payment p) {
        return new PaymentResponse(p.getId(), p.getFacture().getId(), p.getAmount(), p.getPaymentDate(),
                p.getMethod(), p.getReference());
    }
}
