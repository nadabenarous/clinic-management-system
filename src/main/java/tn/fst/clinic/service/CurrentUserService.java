package tn.fst.clinic.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.fst.clinic.dto.*;
import tn.fst.clinic.entity.*;
import tn.fst.clinic.exception.*;
import tn.fst.clinic.repository.*;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.context.SecurityContextHolder;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CurrentUserService {

    private final UserRepository userRepository;
    private final SecretaryRepository secretaryRepository;

    public Secretary secretary() {
        return secretaryRepository.findById(personId())
                .orElseThrow(() -> new AccessDeniedException("Aucune secrétaire liée à ce compte"));
    }

    /** Un médecin n'agit que sur ses propres consultations. */
    public void requireDoctor(Doctor doctor) {
        if (!doctor.getId().equals(personId())) {
            throw new AccessDeniedException("Ce rendez-vous appartient à un autre médecin");
        }
    }

    private Long personId() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        return userRepository.findByUsername(username)
                .map(User::getPerson)
                .map(Person::getId)
                .orElseThrow(() -> new AccessDeniedException("Compte sans personne associée"));
    }
}
