package tn.fst.clinic.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import tn.fst.clinic.entity.User;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByUsername(String username);

    boolean existsByUsername(String username);
}
