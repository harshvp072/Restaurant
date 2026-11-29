package com.rms.common.exception;

import lombok.Getter;
import org.springframework.http.HttpStatus;

@Getter
public class RmsException extends RuntimeException {

    private final HttpStatus status;
    private final String errorCode;

    public RmsException(String message, HttpStatus status, String errorCode) {
        super(message);
        this.status = status;
        this.errorCode = errorCode;
    }

    public static RmsException notFound(String entity, Object id) {
        return new RmsException(
                entity + " not found with id: " + id,
                HttpStatus.NOT_FOUND,
                "RESOURCE_NOT_FOUND"
        );
    }

    public static RmsException badRequest(String message) {
        return new RmsException(message, HttpStatus.BAD_REQUEST, "BAD_REQUEST");
    }

    public static RmsException forbidden(String message) {
        return new RmsException(message, HttpStatus.FORBIDDEN, "FORBIDDEN");
    }

    public static RmsException conflict(String message) {
        return new RmsException(message, HttpStatus.CONFLICT, "CONFLICT");
    }

    public static RmsException insufficientStock(String ingredient, double available, double required) {
        return new RmsException(
                String.format("Insufficient stock for '%s'. Available: %.3f, Required: %.3f",
                        ingredient, available, required),
                HttpStatus.CONFLICT,
                "INSUFFICIENT_STOCK"
        );
    }
}
