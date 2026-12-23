# Clinic Management System

Spring Boot 4.1.4, JDK 17, Spring Data JPA, MySQL, Spring Security, Maven.

## Démarrer dans IntelliJ IDEA
1. Décompresser, puis **File > Open** et choisir le dossier `clinic-management-system`.
2. Choisir un **JDK 17** (File > Project Structure > SDK) et laisser Maven importer (Internet nécessaire).
3. Activer *Annotation Processing* si IntelliJ le propose (Lombok).
4. Démarrer MySQL (installation locale, ou `docker compose up -d`).
   Identifiants par défaut : `root` / `root`. Sinon définir `DB_USERNAME` et `DB_PASSWORD`.
5. Lancer `ClinicApplication`.

Interface de test : http://localhost:8080/swagger-ui.html (bouton **Authorize**).
Des exemples de requêtes sont dans `requests.http`.

## Comptes de démonstration (mot de passe : `clinic123`)
| Utilisateur | Rôle | Accès principal |
|---|---|---|
| admin | ADMIN | utilisateurs, médecins, spécialités, lecture des factures, statistiques |
| secretary | SECRETARY | patients, rendez-vous, disponibilités, factures, paiements |
| doctor | DOCTOR | planning, dossiers médicaux, consultations, ordonnances |
| director | DIRECTOR | statistiques, lecture des factures |

Pour désactiver les données de démonstration : `app.seed-demo=false`.

## Structure (`tn.fst.clinic`)
`entity` · `enums` · `repository` · `service` · `controller` · `config` · `dto` · `exception`

## Règles métier
- Pas de chevauchement de rendez-vous pour un médecin (les annulés ne comptent pas ;
  10:00-10:30 et 10:30-11:00 sont autorisés). Le médecin est verrouillé pendant la réservation.
- Un rendez-vous doit tenir dans une disponibilité active du médecin.
- Seule une secrétaire connectée réserve ou annule (un rendez-vous a toujours une secrétaire).
- Un médecin ne saisit que ses propres consultations et ordonnances (il peut lire les autres).
- Le rôle d'un compte correspond à la sous-classe de `Person` ; l'ADMIN n'a pas de `Person`.

## Choix d'interprétation (à valider)
- `dayOfWeek` : 1 = lundi ... 7 = dimanche.
- `totalAmount` = sous-total + taxes - part assurance (reste à charge) ;
  `getBalance()` = `totalAmount` - paiements.

## Reste à faire par rapport au cahier des charges
- Export PDF d'une facture.
- Statistique « nouveaux patients par période » (le diagramme n'a pas de date de création sur `Patient`).
- Filtre des statistiques par médecin.
- Frontend React.
