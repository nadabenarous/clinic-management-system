package tn.fst.clinic.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.fst.clinic.entity.FactureItem;

public interface FactureItemRepository extends JpaRepository<FactureItem, Long> {
}
