package tn.fst.clinic.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import tn.fst.clinic.enums.UserRole;

/** password : obligatoire à la création, facultatif à la modification. */
public record UserRequest(
        @NotBlank String username,
        @Size(min = 8, max = 72) String password,
        @NotNull UserRole role,
        Long personId,
        Boolean active) {
}
