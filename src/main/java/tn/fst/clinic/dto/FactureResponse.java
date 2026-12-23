package tn.fst.clinic.dto;

import tn.fst.clinic.entity.Facture;
import tn.fst.clinic.enums.FactureStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record FactureResponse(Long id, String factureNumber, LocalDate issueDate, Long consultationId,
                              Long patientId, String patientName, BigDecimal subtotal, BigDecimal taxAmount,
                              BigDecimal insuranceAmount, BigDecimal totalAmount, BigDecimal balance,
                              FactureStatus status, List<FactureItemDto> items) {

    public static FactureResponse from(Facture f) {
        var patient = f.getConsultation().getAppointment().getPatient();
        return new FactureResponse(f.getId(), f.getFactureNumber(), f.getIssueDate(), f.getConsultation().getId(),
                patient.getId(), patient.getFullName(), f.getSubtotal(), f.getTaxAmount(), f.getInsuranceAmount(),
                f.getTotalAmount(), f.getBalance(), f.getStatus(),
                f.getItems().stream().map(FactureItemDto::from).toList());
    }
}
