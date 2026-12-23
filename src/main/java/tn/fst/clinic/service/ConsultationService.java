package tn.fst.clinic.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.fst.clinic.dto.*;
import tn.fst.clinic.entity.*;
import tn.fst.clinic.exception.*;
import tn.fst.clinic.repository.*;
import tn.fst.clinic.enums.AppointmentStatus;
import tn.fst.clinic.enums.ConsultationStatus;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class ConsultationService {

    private final ConsultationRepository repository;
    private final AppointmentRepository appointmentRepository;
    private final FactureRepository factureRepository;
    private final CurrentUserService currentUser;

    @Transactional(readOnly = true)
    public List<ConsultationResponse> history(Long patientId) {
        return repository.findByAppointmentPatientIdOrderByConsultationDateDesc(patientId).stream()
                .map(ConsultationResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public ConsultationResponse findById(Long id) {
        return ConsultationResponse.from(get(id));
    }

    public ConsultationResponse create(ConsultationRequest r) {
        if (r.appointmentId() == null) {
            throw new BusinessException("appointmentId est obligatoire");
        }
        Appointment appointment = appointmentRepository.findById(r.appointmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Rendez-vous", r.appointmentId()));
        currentUser.requireDoctor(appointment.getDoctor());
        if (appointment.getStatus() == AppointmentStatus.CANCELLED
                || appointment.getStatus() == AppointmentStatus.NO_SHOW) {
            throw new BusinessException("Pas de consultation pour un rendez-vous " + appointment.getStatus());
        }
        if (repository.existsByAppointmentId(appointment.getId())) {
            throw new BusinessException("Ce rendez-vous a déjà une consultation");
        }
        Consultation c = new Consultation();
        c.setAppointment(appointment);
        c.setConsultationDate(LocalDateTime.now());
        fill(c, r);
        return ConsultationResponse.from(repository.save(c));
    }

    public ConsultationResponse update(Long id, ConsultationRequest r) {
        Consultation c = getOwned(id);
        if (c.getStatus() == ConsultationStatus.COMPLETED) {
            throw new BusinessException("Une consultation terminée n'est plus modifiable");
        }
        fill(c, r);
        return ConsultationResponse.from(c);
    }

    public ConsultationResponse complete(Long id) {
        Consultation c = getOwned(id);
        c.complete();
        c.getAppointment().setStatus(AppointmentStatus.COMPLETED);
        return ConsultationResponse.from(c);
    }

    public void delete(Long id) {
        Consultation c = getOwned(id);
        if (c.getStatus() == ConsultationStatus.COMPLETED || factureRepository.existsByConsultationId(id)) {
            throw new BusinessException("Une consultation terminée ou facturée ne peut pas être supprimée");
        }
        repository.delete(c);
    }

    private void fill(Consultation c, ConsultationRequest r) {
        c.setSymptoms(r.symptoms());
        c.setDiagnosis(r.diagnosis());
        c.setObservations(r.observations());
        c.setExamsRequested(r.examsRequested());
    }

    private Consultation getOwned(Long id) {
        Consultation c = get(id);
        currentUser.requireDoctor(c.getAppointment().getDoctor());
        return c;
    }

    private Consultation get(Long id) {
        return repository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Consultation", id));
    }
}
