package tn.fst.clinic.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import tn.fst.clinic.entity.Facture;
import tn.fst.clinic.enums.FactureStatus;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface FactureRepository extends JpaRepository<Facture, Long> {

    boolean existsByConsultationId(Long consultationId);

    long countByStatusIn(List<FactureStatus> statuses);

    /** Verrou pour éviter deux paiements simultanés sur la même facture. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select f from Facture f where f.id = :id")
    Optional<Facture> findByIdForUpdate(@Param("id") Long id);

    @Query("""
            select f from Facture f
            where (:patientId is null or f.consultation.appointment.patient.id = :patientId)
              and (:status is null or f.status = :status)
              and f.issueDate between :from and :to
            order by f.issueDate desc, f.id desc
            """)
    List<Facture> search(@Param("patientId") Long patientId,
                         @Param("status") FactureStatus status,
                         @Param("from") LocalDate from,
                         @Param("to") LocalDate to);
}
