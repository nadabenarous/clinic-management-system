package tn.fst.clinic.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;

import java.util.List;

public record PrescriptionRequest(String instructions, @NotEmpty List<@Valid PrescriptionItemDto> items) {
}
