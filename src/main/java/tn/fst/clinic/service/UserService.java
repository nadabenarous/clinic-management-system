package tn.fst.clinic.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.fst.clinic.dto.*;
import tn.fst.clinic.entity.*;
import tn.fst.clinic.exception.*;
import tn.fst.clinic.repository.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import tn.fst.clinic.enums.UserRole;

import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class UserService {

    private final UserRepository repository;
    private final PersonRepository personRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional(readOnly = true)
    public List<UserResponse> findAll() {
        return repository.findAll().stream().map(UserResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public UserResponse findById(Long id) {
        return UserResponse.from(get(id));
    }

    public UserResponse create(UserRequest request) {
        if (request.password() == null) {
            throw new BusinessException("Le mot de passe est obligatoire");
        }
        if (repository.existsByUsername(request.username())) {
            throw new BusinessException("Nom d'utilisateur déjà utilisé");
        }
        return save(new User(), request);
    }

    public UserResponse update(Long id, UserRequest request) {
        return save(get(id), request);
    }

    public void delete(Long id) {
        repository.delete(get(id));
    }

    private UserResponse save(User user, UserRequest r) {
        user.setUsername(r.username());
        if (r.password() != null) {
            user.setPasswordHash(passwordEncoder.encode(r.password()));
        }
        user.setRole(r.role());
        user.setActive(r.active() == null || r.active());
        user.setPerson(resolvePerson(r.role(), r.personId()));
        return UserResponse.from(repository.save(user));
    }

    /** Le rôle doit correspondre à la sous-classe de Person ; un ADMIN n'a pas de Person. */
    private Person resolvePerson(UserRole role, Long personId) {
        if (role == UserRole.ADMIN) {
            if (personId != null) {
                throw new BusinessException("Un administrateur n'est lié à aucune personne");
            }
            return null;
        }
        if (personId == null) {
            throw new BusinessException("personId est obligatoire pour le rôle " + role);
        }
        Person person = (Person) org.hibernate.Hibernate.unproxy(
                personRepository.findById(personId)
                        .orElseThrow(() -> new ResourceNotFoundException("Personne", personId))
        );
        boolean matches = switch (role) {
            case SECRETARY -> person instanceof Secretary;
            case DOCTOR -> person instanceof Doctor;
            case DIRECTOR -> person instanceof Director;
            case ADMIN -> false;
        };
        if (!matches) {
            throw new BusinessException("Le rôle " + role + " ne correspond pas à cette personne");
        }
        return person;
    }

    private User get(Long id) {
        return repository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Utilisateur", id));
    }
}
