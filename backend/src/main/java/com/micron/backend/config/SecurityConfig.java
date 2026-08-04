package com.micron.backend.config;

import com.micron.backend.security.JwtFilter;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

/**
 * Phase 1 access matrix (department-based roles):
 *  - SYSTEM_ADMIN, ADMIN  -> full administration (/api/admin/**)
 *  - IT (+ admins)        -> Customer Management / service (/api/cm/**)
 *  - SALES, ACCOUNTS, PROCUREMENT, LOGISTICS -> gain their module access in
 *    Phases 2-5 as those modules are built; until then they can log in and
 *    use the shared employee endpoints.
 */
@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtFilter jwtFilter;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http.csrf(csrf -> csrf.disable())
            .cors(Customizer.withDefaults())
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                .requestMatchers("/api/auth/**").permitAll()
                .requestMatchers("/api/sysadmin/**").hasRole("SYSTEM_ADMIN")
                .requestMatchers("/api/admin/**").hasAnyRole("SYSTEM_ADMIN", "ADMIN")
                .requestMatchers("/api/inv/**").hasAnyRole("SYSTEM_ADMIN", "ADMIN", "PROCUREMENT_OFFICER", "LOGISTICS_OFFICER")
                .requestMatchers("/api/store/**").hasAnyRole("SYSTEM_ADMIN", "ADMIN", "LOGISTICS_OFFICER")
                .requestMatchers("/api/cm/**").hasAnyRole("SYSTEM_ADMIN", "ADMIN", "IT_OFFICER")
                .requestMatchers("/api/proc/**").hasAnyRole("SYSTEM_ADMIN", "ADMIN", "PROCUREMENT_OFFICER", "SALES_OFFICER")
                .requestMatchers("/api/sales/**").hasAnyRole("SYSTEM_ADMIN", "ADMIN", "PROCUREMENT_OFFICER", "SALES_OFFICER")
                .anyRequest().authenticated())
            .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOriginPatterns(List.of("http://localhost:*", "http://127.0.0.1:*"));
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        config.setMaxAge(3600L);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }
}
