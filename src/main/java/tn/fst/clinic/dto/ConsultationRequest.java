package tn.fst.clinic.dto;

/** appointmentId : obligatoire à la création, ignoré à la modification. */
public record ConsultationRequest(Long appointmentId, String symptoms, String diagnosis, String observations,
                                  String examsRequested) {
}
