package tn.fst.clinic.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import tn.fst.clinic.entity.Patient;

public interface PatientRepository extends JpaRepository<Patient, Long> {

    @Query("""
            select p from Patient p
            where lower(p.firstName) like lower(concat('%', :q, '%'))
               or lower(p.lastName) like lower(concat('%', :q, '%'))
               or p.phone like concat('%', :q, '%')
               or lower(p.fileNumber) like lower(concat('%', :q, '%'))
            """)
    Page<Patient> search(@Param("q") String q, Pageable pageable);
}
