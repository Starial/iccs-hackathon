package com.starial.starial.handler;

import com.starial.starial.model.Customer;
import com.starial.starial.repository.primary.CustomerRepository;
import com.starial.starial.service.JwtService;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.util.UUID;

@Component
@Slf4j
@RequiredArgsConstructor
public class LoginSuccessHandler implements AuthenticationSuccessHandler {

    private final JwtService jwtService;
    private final CustomerRepository customerRepository;

    // Inject the URL from application.yaml
    @Value("${app.frontend-url}")
    private String frontendUrl;

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request, HttpServletResponse response,
                                        Authentication authentication) throws IOException, ServletException {
        try {
            // 1. Extract Details from Google
            OAuth2User oAuth2User = (OAuth2User) authentication.getPrincipal();
            String email = oAuth2User.getAttribute("email");
            String name = oAuth2User.getAttribute("name");
            String pictureUrl = oAuth2User.getAttribute("picture");

            // 2. Use the helper method
            Customer customer = getOrCreateCustomer(email, name, pictureUrl);

            // 3. Generate Tokens
            String accessToken = jwtService.generateAccessToken(
                    customer.getId(),
                    customer.getEmail(),
                    customer.getRole(),
                    customer.getUsername(),
                    customer.getProfilePhotoUrl()
            );
            String refreshToken = UUID.randomUUID().toString();

            // 4. Save Refresh Token
            saveRefreshToken(customer.getId(), refreshToken);

            // 5. Redirect to Frontend dynamically
            String targetUrl = frontendUrl + "/oauth2/redirect" +
                    "?accessToken=" + accessToken +
                    "&refreshToken=" + refreshToken +
                    "&uid=" + customer.getId() +
                    "&role=" + customer.getRole();

            response.sendRedirect(targetUrl);

        } catch (Exception e) {
            log.error("Login Success Handler Error", e);
            // Redirect to frontend login page with error dynamically
            response.sendRedirect(frontendUrl + "/login?error=LoginFailed");
        }
    }

    private Customer getOrCreateCustomer(String email, String name, String photoUrl) {
        return customerRepository.findByEmail(email).map(existingUser -> {
            if (existingUser.getRole() == null) {
                existingUser.setRole("CUSTOMER");
                return customerRepository.save(existingUser);
            }
            return existingUser;
        }).orElseGet(() -> {
            log.info("Creating new customer for email: {}", email);
            Customer newUser = new Customer(email, name, photoUrl);
            return customerRepository.save(newUser);
        });
    }

    private void saveRefreshToken(String uid, String refreshToken) {
        if (uid != null) {
            customerRepository.findById(uid).ifPresent(customer -> {
                customer.setRefreshToken(refreshToken);
                customerRepository.save(customer);
            });
        }
    }
}