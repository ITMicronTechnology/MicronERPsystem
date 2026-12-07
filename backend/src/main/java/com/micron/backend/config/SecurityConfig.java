package com.micron.backend.config;

<<<<<<< HEAD
import com.micron.backend.security.AuditFilter;
import com.micron.backend.security.JwtFilter;
import jakarta.servlet.DispatcherType;
import jakarta.servlet.http.HttpServletResponse;
=======
import com.micron.backend.security.JwtFilter;
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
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

<<<<<<< HEAD
import java.io.IOException;
import java.util.List;

/**
 * Access matrix for the six sections of the ERP.
 *
 *  SYSTEM_ADMIN         -> everything, including the system-admin console
 *  ADMIN                -> everything except the system-admin console, plus
 *                          the shared lookups it needs (departments, roles,
 *                          client contacts) so the admin screens work
 *  IT_OFFICER           -> service desk / CM, stock screens, and sending a
 *                          product to logistics for warranty
 *  PROCUREMENT_OFFICER  -> procurement + the shared commercial endpoints
 *  LOGISTICS_OFFICER    -> logistics portal, store and inventory
 *  STORE_OFFICER        -> store and inventory
 *  ACCOUNTS_OFFICER     -> read-only stock visibility + own leave and profile
 *
 * Rules are evaluated top-down, so the narrow overrides come before the
 * broader namespace rules they carve out of.
 *
 * NOTE: /api/leaves/** is deliberately left to `authenticated()` - every
 * employee applies for their own leave - while approving sits under
 * /api/admin/leaves so only ADMIN and SYSTEM_ADMIN can decide.
=======
import java.util.List;

/**
 * Phase 1 access matrix (department-based roles):
 *  - SYSTEM_ADMIN, ADMIN  -> full administration (/api/admin/**)
 *  - IT (+ admins)        -> Customer Management / service (/api/cm/**)
 *  - SALES, ACCOUNTS, PROCUREMENT, LOGISTICS -> gain their module access in
 *    Phases 2-5 as those modules are built; until then they can log in and
 *    use the shared employee endpoints.
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
 */
@Configuration
@EnableWebSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtFilter jwtFilter;
<<<<<<< HEAD
    private final AuditFilter auditFilter;

    /*
     * Role names are typed by hand in the System Admin console, so the same
     * team turns up under several spellings ("STORE_OFFICER", "Stores",
     * "store keeper"). JwtFilter upper-cases and underscores whatever was
     * typed; these groups then accept the spellings actually in use, so an
     * account is never locked out of its own section over a naming choice.
     *
     * Each group lists ONE team. Nothing here widens a team's access -- a
     * request still has to match a rule built from that team's group.
     */
    private static final String[] SYSTEM_ADMIN = { "SYSTEM_ADMIN", "SYSADMIN" };
    private static final String[] ADMIN        = { "ADMIN", "ADMINISTRATOR" };
    private static final String[] IT           = { "IT_OFFICER", "IT", "IT_SUPPORT", "IT_TECHNICIAN" };
    private static final String[] IT_ADMIN     = { "IT_ADMIN", "IT_ADMINISTRATOR", "IT_MANAGER" };
    private static final String[] PROCUREMENT  = { "PROCUREMENT_OFFICER", "PROCUREMENT", "PURCHASING" };
    private static final String[] SALES        = { "SALES_OFFICER", "SALES" };
    private static final String[] LOGISTICS    = { "LOGISTICS_OFFICER", "LOGISTICS", "DELIVERY_OFFICER", "DELIVERY" };
    private static final String[] STORE        = { "STORE_OFFICER", "STORE", "STORES", "STORE_KEEPER", "STORE_MANAGER" };
    private static final String[] ACCOUNTS     = { "ACCOUNTS_OFFICER", "ACCOUNTS", "ACCOUNT", "ACCOUNTANT", "FINANCE" };

    /** Flattens the given team groups into the flat list hasAnyRole() wants. */
    private static String[] roles(String[]... groups) {
        int n = 0;
        for (String[] g : groups) n += g.length;
        String[] all = new String[n];
        int i = 0;
        for (String[] g : groups) {
            System.arraycopy(g, 0, all, i, g.length);
            i += g.length;
        }
        return all;
    }
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http.csrf(csrf -> csrf.disable())
            .cors(Customizer.withDefaults())
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
<<<<<<< HEAD
            // Without this, Spring's default entry point answers 403 for an expired
            // or missing token, which is indistinguishable from "logged in but the
            // role is not allowed". The UI needs to tell them apart: 401 sends the
            // user back to the login screen, 403 only shows a permission message.
            .exceptionHandling(e -> e
                .authenticationEntryPoint((req, res, ex) ->
                    writeError(res, HttpServletResponse.SC_UNAUTHORIZED,
                               "Your session has expired. Please sign in again."))
                .accessDeniedHandler((req, res, ex) ->
                    writeError(res, HttpServletResponse.SC_FORBIDDEN,
                               "You do not have permission for this action.")))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                /* Spring forwards any 404 / 405 / 500 to /error. Without this the
                   forward is re-checked with no JWT and comes back as 401, which
                   the frontend reads as "session expired" and logs the user out. */
                .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()
                .requestMatchers("/error").permitAll()
                .requestMatchers("/api/auth/**").permitAll()

                /* ---- shared lookups the admin portal needs from the sysadmin namespace ---- */
                .requestMatchers(HttpMethod.GET, "/api/sysadmin/departments").hasAnyRole(roles(SYSTEM_ADMIN, ADMIN))
                .requestMatchers(HttpMethod.GET, "/api/sysadmin/roles").hasAnyRole(roles(SYSTEM_ADMIN, ADMIN))
                .requestMatchers("/api/sysadmin/clients/**").hasAnyRole(roles(SYSTEM_ADMIN, ADMIN))
                .requestMatchers("/api/sysadmin/contacts/**").hasAnyRole(roles(SYSTEM_ADMIN, ADMIN))
                /* ---- the console itself stays system-admin only ---- */
                .requestMatchers("/api/sysadmin/**").hasAnyRole(roles(SYSTEM_ADMIN))

                /* ---- IT Admin: the slice of the admin console that runs the IT
                        department - jobs, the user-activity trail, and read access
                        to the employee and dashboard lookups those screens need ---- */
                .requestMatchers("/api/admin/jobs/**").hasAnyRole(roles(SYSTEM_ADMIN, ADMIN, IT_ADMIN))
                .requestMatchers("/api/admin/audit/**").hasAnyRole(roles(SYSTEM_ADMIN, ADMIN, IT_ADMIN))
                .requestMatchers("/api/admin/repair-items/**").hasAnyRole(roles(SYSTEM_ADMIN, ADMIN, IT_ADMIN))
                .requestMatchers(HttpMethod.GET, "/api/admin/dashboard").hasAnyRole(roles(SYSTEM_ADMIN, ADMIN, IT_ADMIN))
                .requestMatchers(HttpMethod.GET, "/api/admin/employees").hasAnyRole(roles(SYSTEM_ADMIN, ADMIN, IT_ADMIN))
                .requestMatchers(HttpMethod.GET, "/api/admin/customers").hasAnyRole(roles(SYSTEM_ADMIN, ADMIN, IT_ADMIN))

                /* ---- the rest of the admin console (incl. leave approvals,
                        customer management and logistics job assignment) ---- */
                .requestMatchers("/api/admin/**").hasAnyRole(roles(SYSTEM_ADMIN, ADMIN))

                /* ---- IT asks logistics to move a product: open to IT too ---- */
                .requestMatchers("/api/logistics/it-requests/**").hasAnyRole(roles(SYSTEM_ADMIN, ADMIN, IT, IT_ADMIN, LOGISTICS))
                .requestMatchers("/api/logistics/**").hasAnyRole(roles(SYSTEM_ADMIN, ADMIN, LOGISTICS))

                /* ---- inventory & store ----
                   Accounts reads the Store module's own stock list and movement
                   log, so it appears on the GET rule ONLY. The write rule below
                   leaves it out, which is what keeps that section read-only --
                   order matters here, the first matching rule wins. */
                .requestMatchers(HttpMethod.GET, "/api/inv/**")
                    .hasAnyRole(roles(SYSTEM_ADMIN, ADMIN, PROCUREMENT, LOGISTICS, STORE, IT, IT_ADMIN, ACCOUNTS))
                .requestMatchers("/api/inv/**")
                    .hasAnyRole(roles(SYSTEM_ADMIN, ADMIN, PROCUREMENT, LOGISTICS, STORE, IT, IT_ADMIN))
                .requestMatchers("/api/store/**").hasAnyRole(roles(SYSTEM_ADMIN, ADMIN, LOGISTICS, STORE))

                /* Accounts: read-only stock visibility, CSV export, details pop-up. */
                .requestMatchers("/api/accounts/**").hasAnyRole(roles(SYSTEM_ADMIN, ADMIN, ACCOUNTS))

                /* Returns: IT and IT Admin repair them, Logistics may view and add
                   (the add/view-only limit is enforced in ReturnWorkflowService). */
                .requestMatchers("/api/returns/**").hasAnyRole(roles(SYSTEM_ADMIN, ADMIN, IT, IT_ADMIN, LOGISTICS))

                /* ---- service desk, returns & customer management ---- */
                .requestMatchers("/api/cm/**").hasAnyRole(roles(SYSTEM_ADMIN, ADMIN, IT, IT_ADMIN))

                /* ---- commercial (procurement shares these with sales) ---- */
                .requestMatchers("/api/proc/**").hasAnyRole(roles(SYSTEM_ADMIN, ADMIN, PROCUREMENT, SALES))
                .requestMatchers("/api/sales/**").hasAnyRole(roles(SYSTEM_ADMIN, ADMIN, PROCUREMENT, SALES))

                /* ---- shared employee endpoints: /api/me, /api/dashboard,
                        /api/leaves, /api/jobs, /api/worklogs, /api/items,
                        /api/employee/** ---- */
                .anyRequest().authenticated())
            .addFilterBefore(jwtFilter, UsernamePasswordAuthenticationFilter.class)
            // After JwtFilter, so the audit trail knows who made the change.
            .addFilterAfter(auditFilter, JwtFilter.class);
        return http.build();
    }

    /** Same {"error": "..."} shape the rest of the API uses, so the UI can read it. */
    private static void writeError(HttpServletResponse res, int status, String message) throws IOException {
        res.setStatus(status);
        res.setContentType("application/json;charset=UTF-8");
        res.getWriter().write("{\"error\":\"" + message + "\"}");
    }

=======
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

>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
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
