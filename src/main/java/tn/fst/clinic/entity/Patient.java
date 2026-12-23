package tn.fst.clinic.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.time.LocalDate;
import java.time.Period;

@Entity
@Table(name = "patients")
@Getter
@Setter
@NoArgsConstructor
public class Patient extends Person {

    @Column(nullable = false, unique = true, length = 50)
    private String fileNumber;

    @Column(nullable = false)
    private LocalDate dateOfBirth;

    @Column(length = 10)
    private String sex;

    private String address;

    @Column(length = 50)
    private String insuranceNumber;

    @Column(nullable = false)
    private Boolean active = true;

    @OneToOne(mappedBy = "patient", cascade = CascadeType.ALL, orphanRemoval = true)
    private MedicalRecord medicalRecord;

    public int getAge() {
        return Period.between(dateOfBirth, LocalDate.now()).getYears();
    }

    /** Composition : le dossier médical naît avec le patient. */
    public void openMedicalRecord() {
        MedicalRecord record = new MedicalRecord();
        record.setPatient(this);
        this.medicalRecord = record;
    }
}
