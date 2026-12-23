package tn.fst.clinic.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.fst.clinic.entity.Director;

public interface DirectorRepository extends JpaRepository<Director, Long> {
}
