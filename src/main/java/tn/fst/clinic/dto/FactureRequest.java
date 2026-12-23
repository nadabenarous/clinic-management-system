package tn.fst.clinic.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;

import java.math.BigDecimal;
import java.util.List;

public record FactureRequest(
        @NotNull Long consultationId,
        @NotNull @PositiveOrZero BigDecimal taxAmount,
        @NotNull @PositiveOrZero BigDecimal insuranceAmount,
        @NotEmpty List<@Valid FactureItemDto> items) {
}
