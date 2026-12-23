package tn.fst.clinic.dto;

import jakarta.validation.constraints.NotBlank;
import tn.fst.clinic.entity.PrescriptionItem;

public record PrescriptionItemDto(Long id, @NotBlank String medicationName, String dosage, String frequency,
                                  String duration, String instructions) {

    public static PrescriptionItemDto from(PrescriptionItem i) {
        return new PrescriptionItemDto(i.getId(), i.getMedicationName(), i.getDosage(), i.getFrequency(),
                i.getDuration(), i.getInstructions());
    }
}
