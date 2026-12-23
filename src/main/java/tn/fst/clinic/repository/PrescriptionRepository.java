package tn.fst.clinic.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.fst.clinic.entity.Prescription;

import java.util.List;

public interface PrescriptionRepository extends JpaRepository<Prescription, Long> {
    List<Prescription> findByConsultationId(Long consultationId);
}
