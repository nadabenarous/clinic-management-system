package tn.fst.clinic.dto;

import tn.fst.clinic.entity.Prescription;

import java.time.LocalDateTime;
import java.util.List;

public record PrescriptionResponse(Long id, Long consultationId, LocalDateTime createdAt, String instructions,
                                   List<PrescriptionItemDto> items) {

    public static PrescriptionResponse from(Prescription p) {
        return new PrescriptionResponse(p.getId(), p.getConsultation().getId(), p.getCreatedAt(),
                p.getInstructions(), p.getItems().stream().map(PrescriptionItemDto::from).toList());
    }
}
