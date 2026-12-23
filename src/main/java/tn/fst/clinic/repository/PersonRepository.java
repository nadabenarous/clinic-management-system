package tn.fst.clinic.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.fst.clinic.entity.Person;

public interface PersonRepository extends JpaRepository<Person, Long> {
}
