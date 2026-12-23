package tn.fst.clinic.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "secretaries")
@Getter
@Setter
@NoArgsConstructor
public class Secretary extends Person {

    @Column(nullable = false, unique = true, length = 50)
    private String employeeNumber;

    private LocalDate hireDate;

    /** Construit le rendez-vous ; les règles métier sont contrôlées par AppointmentService. */
    public Appointment bookAppointment(Patient patient, Doctor doctor, LocalDateTime start, LocalDateTime end) {
        Appointment appointment = new Appointment();
        appointment.setSecretary(this);
        appointment.setPatient(patient);
        appointment.setDoctor(doctor);
        appointment.setStartAt(start);
        appointment.setEndAt(end);
        return appointment;
    }

    public void cancelAppointment(Appointment appointment) {
        appointment.cancel();
    }
}
