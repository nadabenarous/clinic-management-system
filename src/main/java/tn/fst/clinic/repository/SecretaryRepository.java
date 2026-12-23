package tn.fst.clinic.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.fst.clinic.entity.Secretary;

public interface SecretaryRepository extends JpaRepository<Secretary, Long> {
}
