package tn.fst.clinic.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.fst.clinic.dto.*;
import tn.fst.clinic.entity.*;
import tn.fst.clinic.exception.*;
import tn.fst.clinic.repository.*;
import tn.fst.clinic.enums.ConsultationStatus;
import tn.fst.clinic.enums.FactureStatus;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class FactureService {

    private final FactureRepository repository;
    private final PaymentRepository paymentRepository;
    private final ConsultationRepository consultationRepository;

    @Transactional(readOnly = true)
    public List<FactureResponse> search(Long patientId, FactureStatus status, LocalDate from, LocalDate to) {
        LocalDate start = from != null ? from : LocalDate.of(2000, 1, 1);
        LocalDate end = to != null ? to : LocalDate.of(2100, 1, 1);
        return repository.search(patientId, status, start, end).stream().map(FactureResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public FactureResponse findById(Long id) {
        return FactureResponse.from(get(id));
    }

    @Transactional(readOnly = true)
    public List<BillableConsultation> findBillable() {
        return consultationRepository.findBillable().stream().map(BillableConsultation::from).toList();
    }

    public FactureResponse create(FactureRequest r) {
        Consultation consultation = consultationRepository.findById(r.consultationId())
                .orElseThrow(() -> new ResourceNotFoundException("Consultation", r.consultationId()));
        if (consultation.getStatus() != ConsultationStatus.COMPLETED) {
            throw new BusinessException("La consultation doit être terminée avant facturation");
        }
        if (repository.existsByConsultationId(consultation.getId())) {
            throw new BusinessException("Cette consultation est déjà facturée");
        }
        Facture f = new Facture();
        f.setConsultation(consultation);
        f.setIssueDate(LocalDate.now());
        f.setFactureNumber("FAC-" + f.getIssueDate().getYear() + "-"
                + UUID.randomUUID().toString().substring(0, 8).toUpperCase());
        fill(f, r);
        return FactureResponse.from(repository.save(f));
    }

    /** Possible uniquement tant qu'aucun paiement n'existe. */
    public FactureResponse update(Long id, FactureRequest r) {
        Facture f = getUnpaidForChange(id);
        if (!f.getConsultation().getId().equals(r.consultationId())) {
            throw new BusinessException("La consultation d'une facture ne peut pas être changée");
        }
        fill(f, r);
        repository.flush();
        return FactureResponse.from(f);
    }

    public FactureResponse cancel(Long id) {
        Facture f = getUnpaidForChange(id);
        f.setStatus(FactureStatus.CANCELLED);
        return FactureResponse.from(f);
    }

    public void delete(Long id) {
        repository.delete(getUnpaidForChange(id));
    }

    public PaymentResponse pay(Long factureId, PaymentRequest r) {
        Facture f = lock(factureId);
        if (f.getStatus() == FactureStatus.CANCELLED) {
            throw new BusinessException("Facture annulée");
        }
        if (r.amount().compareTo(f.getBalance()) > 0) {
            throw new BusinessException("Le montant dépasse le reste à payer : " + f.getBalance());
        }
        Payment payment = new Payment();
        payment.setFacture(f);
        payment.setAmount(r.amount());
        payment.setMethod(r.method());
        payment.setReference(r.reference());
        payment.setPaymentDate(LocalDateTime.now());
        paymentRepository.save(payment);
        f.getPayments().add(payment);
        f.refreshStatus();
        return PaymentResponse.from(payment);
    }

    @Transactional(readOnly = true)
    public List<PaymentResponse> payments(Long factureId) {
        return get(factureId).getPayments().stream().map(PaymentResponse::from).toList();
    }

    private void fill(Facture f, FactureRequest r) {
        f.setTaxAmount(r.taxAmount());
        f.setInsuranceAmount(r.insuranceAmount());
        f.getItems().clear();
        r.items().forEach(dto -> {
            FactureItem item = new FactureItem();
            item.setDescription(dto.description());
            item.setQuantity(dto.quantity());
            item.setUnitPrice(dto.unitPrice());
            f.addItem(item);
        });
        if (f.computeTotal().signum() < 0) {
            throw new BusinessException("La part assurance dépasse le montant de la facture");
        }
        f.refreshStatus();
    }

    private Facture getUnpaidForChange(Long id) {
        Facture f = lock(id);
        if (!f.getPayments().isEmpty() || f.getStatus() == FactureStatus.CANCELLED) {
            throw new BusinessException("Facture déjà réglée en partie ou annulée : modification impossible");
        }
        return f;
    }

    private Facture lock(Long id) {
        return repository.findByIdForUpdate(id).orElseThrow(() -> new ResourceNotFoundException("Facture", id));
    }

    private Facture get(Long id) {
        return repository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Facture", id));
    }
}
