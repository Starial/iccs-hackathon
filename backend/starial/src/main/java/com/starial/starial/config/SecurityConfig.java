package com.starial.starial.config;

import com.starial.starial.handler.LoginSuccessHandler;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.LoginUrlAuthenticationEntryPoint;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
//import org.springframework.security.web.util.matcher.AntPathRequestMatcher;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    @Autowired
    private LoginSuccessHandler loginSuccessHandler;

    @Autowired
    private JwtAuthenticationFilter jwtAuthenticationFilter;

    /**
     * Frontend base URL — injected from application.properties/yml.
     * Default: http://localhost:5173 for local development.
     *
     * Set FRONTEND_URL env var (or app property) in production.
     */
    @Value("${app.frontend-url:http://localhost:5173}")
    private String frontendUrl;

    /**
     * Custom 401 entry point — returns JSON instead of redirecting to /login.
     *
     * Without this, Spring Security redirects unauthenticated API requests
     * to /login, which the backend cannot serve (it has no static /login page),
     * causing NoResourceFoundException logged as ERROR.
     *
     * This entry point is used for all non-browser (API / XHR) requests.
     */
    private final AuthenticationEntryPoint jsonUnauthorizedEntryPoint =
            (HttpServletRequest request, HttpServletResponse response,
             org.springframework.security.core.AuthenticationException authException) -> {
                response.setStatus(HttpStatus.UNAUTHORIZED.value());
                response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                response.getWriter().write("{\"error\":\"Unauthorized\",\"status\":401}");
            };

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
                // 1. CORS
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))

                // 2. Disable CSRF (stateless JWT API — no CSRF needed)
                .csrf(AbstractHttpConfigurer::disable)

                // 3. Disable form login — removes DefaultLoginPageGeneratingFilter.
                //    This is critical: without this, Spring re-registers /login as a
                //    form-login endpoint, which conflicts with our SPA frontend.
                .formLogin(AbstractHttpConfigurer::disable)

                // 4. Disable HTTP Basic
                .httpBasic(AbstractHttpConfigurer::disable)

                // 5. Stateless session — no HttpSession created or used
                .sessionManagement(session ->
                        session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))

                // 6. Exception handling:
                //    - API/XHR requests         → JSON 401 (never redirect to /login)
                //    - Real browser navigations → redirect to frontend /login
                //
                // We use a lambda RequestMatcher to distinguish the two cases:
                //   • GET request
                //   • NOT an /api/** path
                //   • Accept header contains "text/html" (browsers send this; Axios/fetch do not)
                //
                // This avoids AntPathRequestMatcher("/**","GET") which matched every GET
                // (including API calls), and avoids RequestHeaderRequestMatcher which
                // only does exact-string matching (browsers send a full Accept value like
                // "text/html,application/xhtml+xml,...", not just "text/html").
                .exceptionHandling(e -> e
                        // Default: JSON 401 for all API / programmatic clients
                        .authenticationEntryPoint(jsonUnauthorizedEntryPoint)
                        // Override only for genuine browser navigations: redirect to frontend /login
                        .defaultAuthenticationEntryPointFor(
                                new LoginUrlAuthenticationEntryPoint(frontendUrl + "/login"),
                                request -> {
                                    String accept = request.getHeader("Accept");
                                    String path   = request.getRequestURI();
                                    return "GET".equalsIgnoreCase(request.getMethod())
                                            && !path.startsWith("/api/")
                                            && accept != null
                                            && accept.contains("text/html");
                                }
                        )
                )

                // 7. Authorization rules
                .authorizeHttpRequests(auth -> auth

                        // ── Static / SPA assets ─────────────────────────────
                        .requestMatchers(
                                "/",
                                "/index.html",
                                "/static/**",
                                "/assets/**",
                                "/*.ico",
                                "/*.json"
                        ).permitAll()

                        // ── Auth & OAuth2 ───────────────────────────────────
                        // /login/** must be permitted so Spring's OAuth2
                        // redirect filter can forward to Google without a 401.
                        .requestMatchers("/api/auth/**", "/login/**", "/oauth2/**").permitAll()

                        // ── Swagger / OpenAPI ───────────────────────────────
                        .requestMatchers(
                                "/v3/api-docs/**",
                                "/swagger-ui/**",
                                "/swagger-ui.html"
                        ).permitAll()

                        // ── Public customer endpoints ───────────────────────
                        .requestMatchers(
                                HttpMethod.POST,
                                "/api/customer/login",
                                "/api/customer/login/phone",
                                "/api/customer/register"
                        ).permitAll()

                        // ── Public read-only data ───────────────────────────
                        .requestMatchers(HttpMethod.GET, "/api/categories/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/products/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/reviews/**", "/api/public/**").permitAll()

                        // ── Role-based endpoints ────────────────────────────
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        .requestMatchers("/api/seller/**").hasRole("SELLER")
                        .requestMatchers("/api/generate-product-data").authenticated()

                        // ── Authenticated customer endpoints ────────────────
                        .requestMatchers("/api/customer/**").authenticated()

                        // ── Catch-all ───────────────────────────────────────
                        .anyRequest().authenticated()
                )

                // 8. JWT filter runs before Spring's UsernamePasswordAuthenticationFilter
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class)

                // 9. OAuth2 social login
                //
                // FIX: Set loginPage() to the FRONTEND login URL.
                // Without this, oauth2Login() registers its own LoginUrlAuthenticationEntryPoint
                // pointing to /login on the backend, which overrides our JSON 401 entry point
                // and causes the NoResourceFoundException errors in the logs.
                .oauth2Login(oauth -> oauth
                        .loginPage(frontendUrl + "/login")
                        .successHandler(loginSuccessHandler)
                );

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(List.of(
                "http://localhost:5173",
                "http://localhost:5174",
                "http://127.0.0.1:5173",
                "http://127.0.0.1:5174"
        ));
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"));
        configuration.setAllowedHeaders(List.of("Authorization", "Content-Type", "X-Requested-With", "Accept"));
        configuration.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}