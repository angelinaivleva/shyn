package kz.shyn.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import kz.shyn.exception.ErrorResponseFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.stereotype.Component;

import java.io.IOException;

/** Returns a JSON 401 when a protected endpoint is called without a valid token. */
@Component
public class RestAuthenticationEntryPoint implements AuthenticationEntryPoint {
    private final ErrorResponseFactory factory;

    public RestAuthenticationEntryPoint(ErrorResponseFactory factory) {
        this.factory = factory;
    }

    @Override
    public void commence(HttpServletRequest request, HttpServletResponse response, AuthenticationException ex) throws IOException {
        factory.write(request, response, HttpStatus.UNAUTHORIZED, "Authentication required: missing, invalid or expired token");
    }
}
