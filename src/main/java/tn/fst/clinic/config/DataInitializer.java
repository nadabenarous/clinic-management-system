package tn.fst.clinic.config;

import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tn.fst.clinic.entity.*;
import tn.fst.clinic.enums.UserRole;
import tn.fst.clinic.repository.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;

/** Données de démonstration, créées une seule fois si aucun utilisateur n'existe. */
@Component
@ConditionalOnProperty(name = "app.seed-demo", havingValue = "true")
@RequiredArgsConstructor
public class DataInitializer implements ApplicationRunner {

    private final UserRepository users;
    private final SpecialtyRepository specialties;
    private final DoctorRepository doctors;
    private final SecretaryRepository secretaries;
    private final DirectorRepository directors;
    private final PatientRepository patients;
    private final PasswordEncoder encoder;

    @Value("${app.demo-password}")
    private String password;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (users.count() > 0) {
            return;
        }
        Specialty cardiology = new Specialty();
        cardiology.setName("Cardiologie");
        specialties.save(cardiology);

        Doctor doctor = person(new Doctor(), "Sami", "Trabelsi");
        doctor.setRegistrationNumber("MED-001");
        doctor.setConsultationFee(new BigDecimal("60.000"));
        doctor.setSpecialty(cardiology);
        for (int day = 1; day <= 5; day++) {
            DoctorAvailability slot = new DoctorAvailability();
            slot.setDoctor(doctor);
            slot.setDayOfWeek(day);
            slot.setStartTime(LocalTime.of(8, 0));
            slot.setEndTime(LocalTime.of(17, 0));
            doctor.getAvailabilities().add(slot);
        }
        doctors.save(doctor);

        Secretary secretary = person(new Secretary(), "Amira", "Gharbi");
        secretary.setEmployeeNumber("SEC-001");
        secretaries.save(secretary);

        Director director = person(new Director(), "Karim", "Jlassi");
        director.setEmployeeNumber("DIR-001");
        directors.save(director);

        Patient patient = person(new Patient(), "Leila", "Mansour");
        patient.setFileNumber("P-0001");
        patient.setDateOfBirth(LocalDate.of(1990, 5, 14));
        patient.openMedicalRecord();
        patients.save(patient);

        account("admin", UserRole.ADMIN, null);
        account("secretary", UserRole.SECRETARY, secretary);
        account("doctor", UserRole.DOCTOR, doctor);
        account("director", UserRole.DIRECTOR, director);
    }

    private <T extends Person> T person(T person, String firstName, String lastName) {
        person.setFirstName(firstName);
        person.setLastName(lastName);
        return person;
    }

    private void account(String username, UserRole role, Person person) {
        User user = new User();
        user.setUsername(username);
        user.setPasswordHash(encoder.encode(password));
        user.setRole(role);
        user.setPerson(person);
        users.save(user);
    }
}
