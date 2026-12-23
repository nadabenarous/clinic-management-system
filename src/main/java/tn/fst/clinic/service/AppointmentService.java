package tn.fst.clinic.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.fst.clinic.dto.*;
import tn.fst.clinic.entity.*;
import tn.fst.clinic.exception.*;
import tn.fst.clinic.repository.*;
import org.springframework.transaction.annotation.Isolation;
import tn.fst.clinic.enums.AppointmentStatus;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class AppointmentService {

    private final AppointmentRepository repository;
    private final DoctorRepository doctorRepository;
    private final PatientRepository patientRepository;
    private final ConsultationRepository consultationRepository;
    private final CurrentUserService currentUser;

    @Transactional(readOnly = true)
    public List<AppointmentResponse> search(Long doctorId, Long patientId, LocalDateTime from, LocalDateTime to) {
        LocalDateTime start = from != null ? from : LocalDateTime.of(2000, 1, 1, 0, 0);
        LocalDateTime end = to != null ? to : LocalDateTime.of(2100, 1, 1, 0, 0);
        return repository.search(doctorId, patientId, start, end).stream().map(AppointmentResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public AppointmentResponse findById(Long id) {
        return AppointmentResponse.from(get(id));
    }

    // READ_COMMITTED : après le verrou, on voit les réservations validées entre-temps.
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public AppointmentResponse book(AppointmentRequest r) {
        Doctor doctor = lockDoctor(r.doctorId());
        Patient patient = getPatient(r.patientId());
        checkSlot(doctor, r.startAt(), r.endAt(), null);
        Appointment appointment = currentUser.secretary()
                .bookAppointment(patient, doctor, r.startAt(), r.endAt());
        appointment.setReason(r.reason());
        appointment.setNotes(r.notes());
        return AppointmentResponse.from(repository.save(appointment));
    }

    /** Modification ou report. */
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public AppointmentResponse update(Long id, AppointmentRequest r) {
        Doctor doctor = lockDoctor(r.doctorId());
        Appointment appointment = get(id);
        requireOpen(appointment);
        requireNoConsultation(id);
        checkSlot(doctor, r.startAt(), r.endAt(), id);
        appointment.setDoctor(doctor);
        appointment.setPatient(getPatient(r.patientId()));
        appointment.setStartAt(r.startAt());
        appointment.setEndAt(r.endAt());
        appointment.setReason(r.reason());
        appointment.setNotes(r.notes());
        return AppointmentResponse.from(appointment);
    }

    public AppointmentResponse cancel(Long id) {
        Appointment appointment = get(id);
        requireNoConsultation(id);
        currentUser.secretary().cancelAppointment(appointment);
        return AppointmentResponse.from(appointment);
    }

    /** CONFIRMED ou NO_SHOW ; l'annulation et la fin ont leurs propres actions. */
    public AppointmentResponse changeStatus(Long id, AppointmentStatus status) {
        if (status != AppointmentStatus.CONFIRMED && status != AppointmentStatus.NO_SHOW) {
            throw new BusinessException("Statuts autorisés ici : CONFIRMED, NO_SHOW");
        }
        Appointment appointment = get(id);
        requireOpen(appointment);
        requireNoConsultation(id);
        appointment.setStatus(status);
        return AppointmentResponse.from(appointment);
    }

    public void delete(Long id) {
        Appointment appointment = get(id);
        if (consultationRepository.existsByAppointmentId(id)) {
            throw new BusinessException("Ce rendez-vous a une consultation et ne peut pas être supprimé");
        }
        repository.delete(appointment);
    }

    private void checkSlot(Doctor doctor, LocalDateTime start, LocalDateTime end, Long excludedId) {
        if (!start.isBefore(end)) {
            throw new BusinessException("Le début doit précéder la fin");
        }
        if (!doctor.isAvailableAt(start, end)) {
            throw new BusinessException("Le médecin n'est pas disponible sur ce créneau");
        }
        if (repository.existsOverlap(doctor.getId(), start, end, excludedId)) {
            throw new BusinessException("Le médecin a déjà un rendez-vous qui chevauche ce créneau");
        }
    }

    private void requireOpen(Appointment a) {
        if (a.getStatus() != AppointmentStatus.SCHEDULED && a.getStatus() != AppointmentStatus.CONFIRMED) {
            throw new BusinessException("Rendez-vous non modifiable (statut " + a.getStatus() + ")");
        }
    }

    /** Un rendez-vous avec consultation ne doit plus être modifié ni annulé. */
    private void requireNoConsultation(Long appointmentId) {
        if (consultationRepository.existsByAppointmentId(appointmentId)) {
            throw new BusinessException("Ce rendez-vous a déjà une consultation : modification impossible");
        }
    }

    private Doctor lockDoctor(Long id) {
        return doctorRepository.findByIdForUpdate(id)
                .orElseThrow(() -> new ResourceNotFoundException("Médecin", id));
    }

    private Patient getPatient(Long id) {
        return patientRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Patient", id));
    }

    private Appointment get(Long id) {
        return repository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Rendez-vous", id));
    }
}