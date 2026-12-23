package tn.fst.clinic.dto;

import tn.fst.clinic.entity.Appointment;
import tn.fst.clinic.enums.AppointmentStatus;

import java.time.LocalDateTime;

public record AppointmentResponse(Long id, LocalDateTime startAt, LocalDateTime endAt, String reason,
                                  AppointmentStatus status, String notes, LocalDateTime createdAt,
                                  Long patientId, String patientName, Long doctorId, String doctorName,
                                  Long secretaryId) {

    public static AppointmentResponse from(Appointment a) {
        return new AppointmentResponse(a.getId(), a.getStartAt(), a.getEndAt(), a.getReason(), a.getStatus(),
                a.getNotes(), a.getCreatedAt(), a.getPatient().getId(), a.getPatient().getFullName(),
                a.getDoctor().getId(), a.getDoctor().getFullName(), a.getSecretary().getId());
    }
}
