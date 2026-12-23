package tn.fst.clinic.dto;

import tn.fst.clinic.entity.Consultation;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** Vue destinée à la secrétaire : aucune donnée médicale. */
public record BillableConsultation(Long consultationId, LocalDateTime date, String patientName, String doctorName,
                                   BigDecimal consultationFee) {

    public static BillableConsultation from(Consultation c) {
        var a = c.getAppointment();
        return new BillableConsultation(c.getId(), c.getConsultationDate(), a.getPatient().getFullName(),
                a.getDoctor().getFullName(), a.getDoctor().getConsultationFee());
    }
}
