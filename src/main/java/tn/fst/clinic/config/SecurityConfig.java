package tn.fst.clinic.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import tn.fst.clinic.repository.UserRepository;

/**
 * Sécurité simple : HTTP Basic et droits par rôle, selon le diagramme de cas d'utilisation.
 * CSRF est désactivé car l'API est sans session ; à revoir si un jour on utilise des cookies.
 */
@Configuration
@EnableWebSecurity
public class SecurityConfig {

    private static final String ADMIN = "ADMIN";
    private static final String SECRETARY = "SECRETARY";
    private static final String DOCTOR = "DOCTOR";
    private static final String DIRECTOR = "DIRECTOR";

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        return http
                .csrf(csrf -> csrf.disable())
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                // L'ordre compte : la première règle qui correspond est appliquée.
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/swagger-ui/**", "/swagger-ui.html", "/v3/api-docs/**", "/error").permitAll()
                        .requestMatchers("/api/users/**", "/api/secretaries/**", "/api/directors/**").hasRole(ADMIN)
                        .requestMatchers(HttpMethod.GET, "/api/doctors/*/availabilities/**").hasAnyRole(SECRETARY, DOCTOR)
                        .requestMatchers("/api/doctors/*/availabilities/**").hasRole(SECRETARY)
                        .requestMatchers(HttpMethod.GET, "/api/doctors/**", "/api/specialties/**").authenticated()
                        .requestMatchers("/api/doctors/**", "/api/specialties/**").hasRole(ADMIN)
                        .requestMatchers("/api/patients/*/medical-record").hasRole(DOCTOR)
                        .requestMatchers(HttpMethod.GET, "/api/patients/**", "/api/appointments/**")
                            .hasAnyRole(SECRETARY, DOCTOR)
                        .requestMatchers("/api/patients/**", "/api/appointments/**").hasRole(SECRETARY)
                        .requestMatchers("/api/consultations/**", "/api/prescriptions/**").hasRole(DOCTOR)
                        .requestMatchers("/api/factures/billable").hasRole(SECRETARY)
                        .requestMatchers(HttpMethod.GET, "/api/factures/**").hasAnyRole(SECRETARY, ADMIN, DIRECTOR)
                        .requestMatchers("/api/factures/**").hasRole(SECRETARY)
                        .requestMatchers("/api/stats/**").hasAnyRole(DIRECTOR, ADMIN)
                        .anyRequest().denyAll())
                .httpBasic(Customizer.withDefaults())
                .build();
    }

    @Bean
    public UserDetailsService userDetailsService(UserRepository users) {
        return username -> users.findByUsername(username)
                .map(u -> org.springframework.security.core.userdetails.User
                        .withUsername(u.getUsername())
                        .password(u.getPasswordHash())
                        .roles(u.getRole().name())
                        .disabled(!u.getActive())
                        .build())
                .orElseThrow(() -> new UsernameNotFoundException(username));
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
