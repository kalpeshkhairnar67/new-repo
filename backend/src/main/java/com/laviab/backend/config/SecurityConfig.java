
package com.laviab.backend.config;

import com.laviab.backend.security.JwtAuthenticationFilter;
import com.laviab.backend.security.CustomUserDetailsService;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final CustomUserDetailsService userDetailsService;

    public SecurityConfig(
            JwtAuthenticationFilter jwtAuthenticationFilter,
            CustomUserDetailsService userDetailsService
    ) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
        this.userDetailsService = userDetailsService;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    private DaoAuthenticationProvider daoAuthenticationProvider() {
        DaoAuthenticationProvider provider =
                new DaoAuthenticationProvider(userDetailsService);

        provider.setPasswordEncoder(passwordEncoder());

        return provider;
    }

    @Bean
    public AuthenticationManager authenticationManager(
            AuthenticationConfiguration configuration
    ) throws Exception {
        return configuration.getAuthenticationManager();
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http
    ) throws Exception {

        http
            .cors(cors -> {})
            .csrf(csrf -> csrf.disable())
            .sessionManagement(session -> session
                    .sessionCreationPolicy(SessionCreationPolicy.STATELESS)
            )
            .authenticationProvider(daoAuthenticationProvider())

            .authorizeHttpRequests(auth -> auth

                // Event registrations and service bookings require a signed-in customer.
                .requestMatchers("/api/events/registrations/**", "/api/services/bookings/**").authenticated()

                // Customer-specific endpoints
                .requestMatchers(
                        "/api/store/records/**",
                        "/api/store/cart/**",
                        "/api/store/wishlist/**"
                ).authenticated()

                // Public POST endpoints
                .requestMatchers(
                        HttpMethod.POST,
                        "/api/auth/login",
                        "/api/auth/google",
                        "/api/auth/register",
                        "/api/auth/business/**",
                        "/api/competitions/register",
                        "/api/payments/competition/**",
                        "/api/bookings/**",
                        "/api/newsletter/**"
                ).permitAll()

                // Public GET endpoints
                .requestMatchers(
                        HttpMethod.GET,
                        "/api/competitions",
                        "/api/competitions/**",
                        "/api/events",
                        "/api/events/**",
                        "/api/awareness",
                        "/api/awareness/**",
                        "/api/services",
                        "/api/services/**",
                        "/api/store/**",
                        "/api/customer/promotions/active",
                        "/uploads/**"
                ).permitAll()

                // Super admin endpoints
                .requestMatchers("/api/super/**")
                    .hasRole("SUPER_ADMIN")

                // Authenticated account endpoints
                .requestMatchers(
                        "/api/auth/me",
                        "/api/auth/business/my-status"
                ).authenticated()

                // Product catalogue permissions
                .requestMatchers(
                        HttpMethod.GET,
                        "/api/admin/catalogue/products/**"
                ).hasAnyAuthority(
                        "ROLE_ADMIN",
                        "ROLE_SUPER_ADMIN",
                        "products.view"
                )

                .requestMatchers(
                        HttpMethod.GET,
                        "/api/admin/products/summary",
                        "/api/admin/products/stock-alerts"
                ).hasAnyAuthority(
                        "ROLE_ADMIN",
                        "ROLE_SUPER_ADMIN",
                        "products.view"
                )

                .requestMatchers(
                        HttpMethod.POST,
                        "/api/admin/catalogue/products/**"
                ).hasAnyAuthority(
                        "ROLE_ADMIN",
                        "ROLE_SUPER_ADMIN",
                        "products.create"
                )

                .requestMatchers(
                        HttpMethod.PUT,
                        "/api/admin/catalogue/products/**"
                ).hasAnyAuthority(
                        "ROLE_ADMIN",
                        "ROLE_SUPER_ADMIN",
                        "products.edit"
                )

                .requestMatchers(
                        HttpMethod.DELETE,
                        "/api/admin/catalogue/products/**"
                ).hasAnyAuthority(
                        "ROLE_ADMIN",
                        "ROLE_SUPER_ADMIN",
                        "products.delete"
                )

                .requestMatchers(
                        HttpMethod.GET,
                        "/api/admin/catalogue/categories/**",
                        "/api/admin/catalogue/offers/**"
                ).hasAnyAuthority(
                        "ROLE_ADMIN",
                        "ROLE_SUPER_ADMIN",
                        "products.view"
                )

                .requestMatchers(
                        HttpMethod.GET,
                        "/api/admin/catalogue/subcategories/*/variant-attributes/**"
                ).hasAnyAuthority(
                        "ROLE_ADMIN",
                        "ROLE_SUPER_ADMIN",
                        "products.view"
                )

                .requestMatchers(
                        HttpMethod.POST,
                        "/api/admin/catalogue/subcategories/*/variant-attributes/**"
                ).hasAnyAuthority(
                        "ROLE_ADMIN",
                        "ROLE_SUPER_ADMIN"
                )

                .requestMatchers(
                        HttpMethod.PUT,
                        "/api/admin/catalogue/subcategories/*/variant-attributes/**"
                ).hasAnyAuthority(
                        "ROLE_ADMIN",
                        "ROLE_SUPER_ADMIN"
                )

                .requestMatchers(
                        HttpMethod.DELETE,
                        "/api/admin/catalogue/subcategories/*/variant-attributes/**"
                ).hasAnyAuthority(
                        "ROLE_ADMIN",
                        "ROLE_SUPER_ADMIN"
                )

                .requestMatchers(
                        HttpMethod.POST,
                        "/api/admin/catalogue/categories/**",
                        "/api/admin/catalogue/offers/**"
                ).hasAnyAuthority(
                        "ROLE_ADMIN",
                        "ROLE_SUPER_ADMIN",
                        "products.create"
                )

                .requestMatchers(
                        HttpMethod.PUT,
                        "/api/admin/catalogue/categories/**",
                        "/api/admin/catalogue/offers/**"
                ).hasAnyAuthority(
                        "ROLE_ADMIN",
                        "ROLE_SUPER_ADMIN",
                        "products.edit"
                )

                .requestMatchers(
                        HttpMethod.DELETE,
                        "/api/admin/catalogue/categories/**",
                        "/api/admin/catalogue/offers/**"
                ).hasAnyAuthority(
                        "ROLE_ADMIN",
                        "ROLE_SUPER_ADMIN",
                        "products.delete"
                )

                .requestMatchers(
                        "/api/admin/catalogue/products/images/**"
                ).hasAnyAuthority(
                        "ROLE_ADMIN",
                        "ROLE_SUPER_ADMIN",
                        "products.create",
                        "products.edit"
                )

                // Promotion permissions
                .requestMatchers(
                        HttpMethod.GET,
                        "/api/admin/promotions/**"
                ).hasAnyAuthority(
                        "ROLE_ADMIN",
                        "ROLE_SUPER_ADMIN",
                        "promotions.view"
                )

                .requestMatchers(
                        HttpMethod.POST,
                        "/api/admin/promotions/**"
                ).hasAnyAuthority(
                        "ROLE_ADMIN",
                        "ROLE_SUPER_ADMIN",
                        "promotions.manage"
                )

                .requestMatchers(
                        HttpMethod.PUT,
                        "/api/admin/promotions/**"
                ).hasAnyAuthority(
                        "ROLE_ADMIN",
                        "ROLE_SUPER_ADMIN",
                        "promotions.manage"
                )

                .requestMatchers(
                        HttpMethod.DELETE,
                        "/api/admin/promotions/**"
                ).hasAnyAuthority(
                        "ROLE_ADMIN",
                        "ROLE_SUPER_ADMIN",
                        "promotions.manage"
                )

                // Business application permissions
                .requestMatchers(
                        HttpMethod.GET,
                        "/api/admin/business-applications/**"
                ).hasAnyAuthority(
                        "ROLE_ADMIN",
                        "ROLE_SUPER_ADMIN",
                        "business_applications.view"
                )

                .requestMatchers(
                        HttpMethod.POST,
                        "/api/admin/business-applications/*/approve"
                ).hasAnyAuthority(
                        "ROLE_ADMIN",
                        "ROLE_SUPER_ADMIN",
                        "business_applications.approve"
                )

                .requestMatchers(
                        HttpMethod.POST,
                        "/api/admin/business-applications/*/reject"
                ).hasAnyAuthority(
                        "ROLE_ADMIN",
                        "ROLE_SUPER_ADMIN",
                        "business_applications.reject"
                )

                // Buyer permissions
                .requestMatchers(
                        HttpMethod.GET,
                        "/api/admin/buyers/**"
                ).hasAnyAuthority(
                        "ROLE_ADMIN",
                        "ROLE_SUPER_ADMIN",
                        "customers.view"
                )

                // Competition permissions
                .requestMatchers(
                        HttpMethod.GET,
                        "/api/admin/competitions/**"
                ).hasAnyAuthority(
                        "ROLE_ADMIN",
                        "ROLE_SUPER_ADMIN",
                        "competitions.view",
                        "registrations.view"
                )

                .requestMatchers(
                        HttpMethod.POST,
                        "/api/admin/competitions/**"
                ).hasAnyAuthority(
                        "ROLE_ADMIN",
                        "ROLE_SUPER_ADMIN",
                        "competitions.manage"
                )

                .requestMatchers(
                        HttpMethod.PUT,
                        "/api/admin/competitions/**"
                ).hasAnyAuthority(
                        "ROLE_ADMIN",
                        "ROLE_SUPER_ADMIN",
                        "competitions.manage"
                )

                .requestMatchers(
                        HttpMethod.DELETE,
                        "/api/admin/competitions/**"
                ).hasAnyAuthority(
                        "ROLE_ADMIN",
                        "ROLE_SUPER_ADMIN",
                        "competitions.manage"
                )

                .requestMatchers(
                        HttpMethod.PATCH,
                        "/api/admin/competitions/registrations/**"
                ).hasAnyAuthority(
                        "ROLE_ADMIN",
                        "ROLE_SUPER_ADMIN",
                        "registrations.manage"
                )

                .requestMatchers(
                        HttpMethod.GET,
                        "/api/admin/competitions/registrations/**"
                ).hasAnyAuthority(
                        "ROLE_ADMIN",
                        "ROLE_SUPER_ADMIN",
                        "registrations.view"
                )

                // Event, Awareness and Service admin endpoints
                .requestMatchers(
                        "/api/admin/events/**",
                        "/api/admin/awareness/**",
                        "/api/admin/services/**"
                ).hasAnyAuthority(
                        "ROLE_ADMIN",
                        "ROLE_SUPER_ADMIN"
                )
                .requestMatchers("/ws/support/**").permitAll()
.requestMatchers("/api/support/**").authenticated()
                // Review permissions
                .requestMatchers(
                        HttpMethod.GET,
                        "/api/admin/reviews/**"
                ).hasAnyAuthority(
                        "ROLE_ADMIN",
                        "ROLE_SUPER_ADMIN",
                        "reviews.view"
                )

                .requestMatchers(
                        HttpMethod.PATCH,
                        "/api/admin/reviews/**"
                ).hasAnyAuthority(
                        "ROLE_ADMIN",
                        "ROLE_SUPER_ADMIN",
                        "reviews.manage"
                )

                // Homepage permissions
                .requestMatchers(
                        "/api/admin/homepage-campaigns/**",
                        "/api/admin/catalogue/homepage-placements/**"
                ).hasAnyAuthority(
                        "ROLE_ADMIN",
                        "ROLE_SUPER_ADMIN",
                        "homepage.view",
                        "homepage.manage"
                )

                // Notification permissions
                .requestMatchers(
                        "/api/admin/notifications/**"
                ).hasAnyAuthority(
                        "ROLE_ADMIN",
                        "ROLE_SUPER_ADMIN",
                        "notifications.view",
                        "notifications.manage"
                )

                // Role management permissions
                .requestMatchers(
                        "/api/admin/role-management/**"
                ).hasAnyAuthority(
                        "ROLE_ADMIN",
                        "ROLE_SUPER_ADMIN",
                        "roles.view",
                        "roles.create",
                        "roles.manage",
                        "employees.view",
                        "employees.create",
                        "employees.manage"
                )

                // Any remaining admin endpoint
                .requestMatchers("/api/admin/**")
                    .hasAnyRole("ADMIN", "SUPER_ADMIN")

                // Everything else requires authentication
                .anyRequest().authenticated()
            )

            .addFilterBefore(
                    jwtAuthenticationFilter,
                    UsernamePasswordAuthenticationFilter.class
            );

        return http.build();
    }
}
