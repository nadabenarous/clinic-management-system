package tn.fst.clinic.dto;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;

public record DoctorRequest(
        @NotBlank String firstName,
        @NotBlank String lastName,
        String phone,
        @Email String email,
        @NotBlank String registrationNumber,
        @NotNull @PositiveOrZero BigDecimal consultationFee,
        @NotNull Long specialtyId,
        Boolean active) implements PersonFields {
}
