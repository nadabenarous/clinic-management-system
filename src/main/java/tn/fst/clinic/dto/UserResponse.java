package tn.fst.clinic.dto;

import tn.fst.clinic.entity.User;
import tn.fst.clinic.enums.UserRole;

public record UserResponse(Long id, String username, UserRole role, Boolean active, Long personId, String fullName) {

    public static UserResponse from(User u) {
        var p = u.getPerson();
        return new UserResponse(u.getId(), u.getUsername(), u.getRole(), u.getActive(),
                p == null ? null : p.getId(), p == null ? null : p.getFullName());
    }
}
