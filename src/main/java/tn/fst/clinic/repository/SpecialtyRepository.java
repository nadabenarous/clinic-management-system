package tn.fst.clinic.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.fst.clinic.entity.Specialty;

public interface SpecialtyRepository extends JpaRepository<Specialty, Long> {
    boolean existsByNameIgnoreCase(String name);
}
