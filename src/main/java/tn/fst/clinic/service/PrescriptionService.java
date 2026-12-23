package tn.fst.clinic.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.fst.clinic.dto.*;
import tn.fst.clinic.entity.*;
import tn.fst.clinic.exception.*;
import tn.fst.clinic.repository.*;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class PrescriptionService {

    private final PrescriptionRepository repository;
    private final ConsultationRepository consultationRepository;
    private final CurrentUserService currentUser;

    @Transactional(readOnly = true)
    public List<PrescriptionResponse> findByConsultation(Long consultationId) {
        return repository.findByConsultationId(consultationId).stream().map(PrescriptionResponse::from).toList();
    }

    public PrescriptionResponse create(Long consultationId, PrescriptionRequest request) {
        Consultation consultation = consultationRepository.findById(consultationId)
                .orElseThrow(() -> new ResourceNotFoundException("Consultation", consultationId));
        currentUser.requireDoctor(consultation.getAppointment().getDoctor());
        Prescription p = new Prescription();
        p.setConsultation(consultation);
        fill(p, request);
        return PrescriptionResponse.from(repository.save(p));
    }

    public PrescriptionResponse update(Long id, PrescriptionRequest request) {
        Prescription p = getOwned(id);
        fill(p, request);
        repository.flush();
        return PrescriptionResponse.from(p);
    }

    public void delete(Long id) {
        repository.delete(getOwned(id));
    }

    private void fill(Prescription p, PrescriptionRequest r) {
        p.setInstructions(r.instructions());
        p.getItems().clear();
        r.items().forEach(dto -> {
            PrescriptionItem item = new PrescriptionItem();
            item.setMedicationName(dto.medicationName());
            item.setDosage(dto.dosage());
            item.setFrequency(dto.frequency());
            item.setDuration(dto.duration());
            item.setInstructions(dto.instructions());
            p.addItem(item);
        });
    }

    private Prescription getOwned(Long id) {
        Prescription p = repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Ordonnance", id));
        currentUser.requireDoctor(p.getConsultation().getAppointment().getDoctor());
        return p;
    }
}
