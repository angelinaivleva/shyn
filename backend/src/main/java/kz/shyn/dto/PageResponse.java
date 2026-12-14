package kz.shyn.dto;

import org.springframework.data.domain.Page;

import java.util.List;

/** Stable pagination envelope; Spring's Page is never serialised directly. */
public record PageResponse<T>(List<T> content, int page, int size, long totalElements, int totalPages) {
    public static <T> PageResponse<T> of(Page<?> page, List<T> content) {
        return new PageResponse<>(content, page.getNumber(), page.getSize(), page.getTotalElements(), page.getTotalPages());
    }
}
