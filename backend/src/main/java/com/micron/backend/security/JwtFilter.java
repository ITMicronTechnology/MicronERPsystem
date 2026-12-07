package com.micron.backend.security;

import io.jsonwebtoken.Claims;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

@Component
@RequiredArgsConstructor
public class JwtFilter extends OncePerRequestFilter {

    private final JwtUtil jwtUtil;

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain chain) throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith("Bearer ")) {
            String token = header.substring(7);
            if (jwtUtil.isValid(token)) {
                Claims claims = jwtUtil.parse(token);
                String username = claims.getSubject();
                String role = claims.get("role", String.class);
                var auth = new UsernamePasswordAuthenticationToken(
                        username, null,
<<<<<<< HEAD
                        List.of(new SimpleGrantedAuthority("ROLE_" + normaliseRole(role))));
=======
                        List.of(new SimpleGrantedAuthority("ROLE_" + role)));
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
                SecurityContextHolder.getContext().setAuthentication(auth);
            }
        }
        chain.doFilter(request, response);
    }
<<<<<<< HEAD

    /**
     * Role names are typed by hand in the System Admin console, so the same
     * team turns up as "Stores", "store officer" or "STORE_OFFICER" depending
     * on who created the account. Spring's hasAnyRole() compares the authority
     * exactly, so without this an account named "Stores" matched no rule at
     * all and every request came back 403.
     *
     * Upper-cases and folds spaces / hyphens to underscores. It does NOT
     * invent permissions: the normalised name still has to appear in a
     * SecurityConfig rule.
     */
    private static String normaliseRole(String role) {
        if (role == null) return "";
        return role.trim().toUpperCase(java.util.Locale.ROOT).replaceAll("[\s-]+", "_");
    }
=======
>>>>>>> 7f7ab8fffa2c85100b43cf5439f0ba6b3665ca07
}
