package kz.shyn.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import kz.shyn.exception.ErrorResponseFactory;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;

/** Returns a JSON 403 when an authenticated user lacks the required role. */
@Component
public class RestAccessDeniedHandler implements AccessDeniedHandler {
    private final ErrorResponseFactory factory;

    public RestAccessDeniedHandler(ErrorResponseFactory factory) {
        this.factory = factory;
    }

    @Override
    public void handle(HttpServletRequest request, HttpServletResponse response, AccessDeniedException ex) throws IOException {
        factory.write(request, response, HttpStatus.FORBIDDEN, "You do not have permission to perform this action");
    }
}
