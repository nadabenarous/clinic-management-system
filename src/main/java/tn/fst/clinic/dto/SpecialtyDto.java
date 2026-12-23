package tn.fst.clinic.dto;

import jakarta.validation.constraints.NotBlank;
import tn.fst.clinic.entity.Specialty;

public record SpecialtyDto(Long id, @NotBlank String name, String description) {

    public static SpecialtyDto from(Specialty s) {
        return new SpecialtyDto(s.getId(), s.getName(), s.getDescription());
    }
}
