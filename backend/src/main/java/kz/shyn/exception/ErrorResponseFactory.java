package kz.shyn.exception;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import com.fasterxml.jackson.databind.ObjectMapper;
import kz.shyn.dto.ErrorResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.time.Instant;
import java.util.List;

/** Builds the single error JSON shape used by the advice, the entry point and the access-denied handler. */
@Component
public class ErrorResponseFactory {
    private final ObjectMapper objectMapper;

    public ErrorResponseFactory(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public ErrorResponse build(HttpStatus status, String message, String path, List<ErrorResponse.FieldErrorItem> fieldErrors) {
        return new ErrorResponse(Instant.now(), status.value(), status.getReasonPhrase(), message, path,
                fieldErrors == null ? List.of() : fieldErrors);
    }

    public void write(HttpServletRequest request, HttpServletResponse response, HttpStatus status, String message) throws IOException {
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        objectMapper.writeValue(response.getOutputStream(), build(status, message, request.getRequestURI(), List.of()));
    }
}
