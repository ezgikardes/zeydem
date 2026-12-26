package com.zeydem.config;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.provisioning.InMemoryUserDetailsManager;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.servlet.HandlerExceptionResolver;

// Who may call what: decisions/008-admin-session.md
@Configuration
public class SecurityConfig {

    @Bean
    SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            @Qualifier("handlerExceptionResolver") HandlerExceptionResolver errors) throws Exception {
        http
                // The backend's cookie never reaches a browser, so CSRF has nothing to protect
                .csrf(csrf -> csrf.disable())
                .formLogin(form -> form.disable())
                .httpBasic(basic -> basic.disable())
                .authorizeHttpRequests(paths -> paths
                        .requestMatchers(HttpMethod.POST, "/admin/login").permitAll()
                        .requestMatchers("/admin/**").authenticated()
                        .anyRequest().permitAll())
                // No session: ProblemDetailHandler writes the 401, as for every other error
                .exceptionHandling(handling -> handling.authenticationEntryPoint(
                        (request, response, noSession) ->
                                errors.resolveException(request, response, null, noSession)));
        return http.build();
    }

    // The one producer account; only the hash is in the environment, never the password
    @Bean
    UserDetailsService producerAccount(@Value("${admin.username}") String username,
                                       @Value("${admin.password-hash}") String passwordHash) {
        return new InMemoryUserDetailsManager(
                User.withUsername(username).password(passwordHash).roles("PRODUCER").build());
    }

    // Checks the typed password against the hash with BCrypt
    @Bean
    AuthenticationManager authenticationManager(UserDetailsService producerAccount) {
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider(producerAccount);
        provider.setPasswordEncoder(new BCryptPasswordEncoder());
        return new ProviderManager(provider);
    }
}
