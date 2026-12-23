package tn.fst.clinic.dto;

import tn.fst.clinic.entity.Consultation;
import tn.fst.clinic.enums.ConsultationStatus;

import java.time.LocalDateTime;

public record ConsultationResponse(Long id, Long appointmentId, LocalDateTime consultationDate, String symptoms,
                                   String diagnosis, String observations, String examsRequested,
                                   ConsultationStatus status) {

    public static ConsultationResponse from(Consultation c) {
        return new ConsultationResponse(c.getId(), c.getAppointment().getId(), c.getConsultationDate(),
                c.getSymptoms(), c.getDiagnosis(), c.getObservations(), c.getExamsRequested(), c.getStatus());
    }
}
