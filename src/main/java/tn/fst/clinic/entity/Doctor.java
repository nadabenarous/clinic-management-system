package tn.fst.clinic.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "doctors")
@Getter
@Setter
@NoArgsConstructor
public class Doctor extends Person {

    @Column(nullable = false, unique = true, length = 50)
    private String registrationNumber;

    @Column(nullable = false, precision = 10, scale = 3)
    private BigDecimal consultationFee;

    @Column(nullable = false)
    private Boolean active = true;

    /** Version 1 : un médecin possède une seule spécialité. */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "specialty_id", nullable = false)
    private Specialty specialty;

    @OneToMany(mappedBy = "doctor", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<DoctorAvailability> availabilities = new ArrayList<>();

    /**
     * Vrai si le médecin est actif et si une de ses plages horaires couvre tout l'intervalle.
     * Les conflits avec d'autres rendez-vous sont vérifiés par AppointmentService.
     */
    public boolean isAvailableAt(LocalDateTime start, LocalDateTime end) {
        if (!Boolean.TRUE.equals(active) || !start.isBefore(end)
                || !start.toLocalDate().equals(end.toLocalDate())) {
            return false;
        }
        return availabilities.stream().anyMatch(a -> a.covers(start, end));
    }
}
