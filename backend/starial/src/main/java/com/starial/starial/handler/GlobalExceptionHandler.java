package com.starial.starial.handler;

import jakarta.servlet.http.HttpServletRequest;
import lombok.extern.slf4j.Slf4j;
import org.apache.catalina.connector.ClientAbortException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotWritableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.async.AsyncRequestNotUsableException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

import java.io.IOException;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * GlobalExceptionHandler — centralised error handling for all REST controllers.
 *
 * Key suppressions:
 *  - ClientAbortException / AsyncRequestNotUsableException:
 *      The client closed the HTTP connection mid-stream (e.g. user navigated away
 *      while a large /api/products response was being flushed). This is not a server
 *      error — suppress it at DEBUG level so it doesn't flood the ERROR log.
 *  - IOException "connection aborted / reset":
 *      Same root cause surfacing as a plain IOException from Tomcat's output buffer.
 *  - HttpMessageNotWritableException:
 *      Spring wraps ClientAbortException inside this before our specific handlers
 *      can intercept it, causing false ERROR logs. We unwrap the cause chain here
 *      to detect and suppress client-disconnect cases silently at DEBUG level.
 *
 * Placed in the `handler` package to match project structure.
 */
@RestControllerAdvice
@Slf4j
public class GlobalExceptionHandler {

    // ─── Client disconnected mid-stream ──────────────────────────────────────
    // These are NOT server errors. The client dropped the TCP connection before
    // the response finished flushing. Log at DEBUG only — never ERROR.

    @ExceptionHandler(ClientAbortException.class)
    public ResponseEntity<?> handleClientAbort(
            ClientAbortException ex, HttpServletRequest request) {
        log.debug("Client aborted connection [{}] {}", request.getMethod(), request.getRequestURI());
        // Response is already partially written — returning null is correct here.
        // Spring will not attempt to write any additional response body.
        return null;
    }

    @ExceptionHandler(AsyncRequestNotUsableException.class)
    public ResponseEntity<?> handleAsyncNotUsable(
            AsyncRequestNotUsableException ex, HttpServletRequest request) {
        log.debug("Async response not usable (client disconnected) [{}] {}",
                request.getMethod(), request.getRequestURI());
        return null;
    }

    // ─── HttpMessageNotWritableException ─────────────────────────────────────
    // Spring wraps ClientAbortException inside HttpMessageNotWritableException
    // before our specific handlers above can intercept it — causing false ERROR
    // logs. We unwrap the full cause chain here to detect client-disconnect cases
    // and suppress them at DEBUG. Only genuine serialization failures reach ERROR.

    @ExceptionHandler(HttpMessageNotWritableException.class)
    public ResponseEntity<?> handleNotWritable(
            HttpMessageNotWritableException ex, HttpServletRequest request) {

        Throwable cause = ex.getCause();
        while (cause != null) {
            if (cause instanceof ClientAbortException
                    || cause instanceof AsyncRequestNotUsableException) {
                log.debug("Client disconnected mid-response (caught in HttpMessageNotWritableException) [{}] {}",
                        request.getMethod(), request.getRequestURI());
                return null; // Response already partially written — nothing to send back
            }
            if (cause instanceof IOException ioEx) {
                String msg = ioEx.getMessage() != null ? ioEx.getMessage().toLowerCase() : "";
                if (msg.contains("aborted") || msg.contains("reset") || msg.contains("broken pipe")) {
                    log.debug("I/O abort during response write (caught in HttpMessageNotWritableException) [{}] {}: {}",
                            request.getMethod(), request.getRequestURI(), ioEx.getMessage());
                    return null;
                }
            }
            cause = cause.getCause();
        }

        // Genuine serialization failure — not a disconnect
        log.error("Could not write JSON response [{}] {}", request.getMethod(), request.getRequestURI(), ex);
        return error(HttpStatus.INTERNAL_SERVER_ERROR, "Response serialization failed");
    }

    // ─── Generic IOException — filter out "aborted" / "reset" variants ───────

    @ExceptionHandler(IOException.class)
    public ResponseEntity<?> handleIOException(
            IOException ex, HttpServletRequest request) {
        String msg = ex.getMessage() != null ? ex.getMessage().toLowerCase() : "";
        if (msg.contains("aborted") || msg.contains("reset") || msg.contains("broken pipe")) {
            log.debug("I/O error (client disconnected) [{}] {}: {}",
                    request.getMethod(), request.getRequestURI(), ex.getMessage());
            return null;
        }
        log.error("Unhandled IOException in API [{}] {}", request.getMethod(), request.getRequestURI(), ex);
        return error(HttpStatus.INTERNAL_SERVER_ERROR, "IO error: " + ex.getMessage());
    }

    // ─── Security ─────────────────────────────────────────────────────────────

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<?> handleAccessDenied(
            AccessDeniedException ex, HttpServletRequest request) {
        log.warn("Access denied [{}] {}: {}", request.getMethod(), request.getRequestURI(), ex.getMessage());
        return error(HttpStatus.FORBIDDEN, "Access denied: " + ex.getMessage());
    }

    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<?> handleAuthenticationException(
            AuthenticationException ex, HttpServletRequest request) {
        log.warn("Authentication failed [{}] {}: {}", request.getMethod(), request.getRequestURI(), ex.getMessage());
        return error(HttpStatus.UNAUTHORIZED, "Authentication required: " + ex.getMessage());
    }

    // ─── Validation ───────────────────────────────────────────────────────────

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<?> handleValidation(MethodArgumentNotValidException ex) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("error", "Validation failed");
        Map<String, String> fieldErrors = new LinkedHashMap<>();
        ex.getBindingResult().getFieldErrors()
                .forEach(fe -> fieldErrors.put(fe.getField(), fe.getDefaultMessage()));
        body.put("fieldErrors", fieldErrors);
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(body);
    }

    @ExceptionHandler(MissingServletRequestParameterException.class)
    public ResponseEntity<?> handleMissingParam(MissingServletRequestParameterException ex) {
        return error(HttpStatus.BAD_REQUEST,
                "Missing required parameter: " + ex.getParameterName());
    }

    // ─── File upload too large ────────────────────────────────────────────────

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<?> handleMaxUploadSize(MaxUploadSizeExceededException ex) {
        return error(HttpStatus.PAYLOAD_TOO_LARGE,
                "File too large. Maximum allowed size exceeded.");
    }

    // ─── Business logic / runtime errors ─────────────────────────────────────

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<?> handleIllegalArgument(
            IllegalArgumentException ex, HttpServletRequest request) {
        log.warn("Bad request [{}] {}: {}", request.getMethod(), request.getRequestURI(), ex.getMessage());
        return error(HttpStatus.BAD_REQUEST, ex.getMessage());
    }

    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<?> handleRuntime(
            RuntimeException ex, HttpServletRequest request) {
        log.error("Unhandled RuntimeException [{}] {}", request.getMethod(), request.getRequestURI(), ex);
        return error(HttpStatus.INTERNAL_SERVER_ERROR, ex.getMessage());
    }

    // ─── Catch-all ────────────────────────────────────────────────────────────

    @ExceptionHandler(Exception.class)
    public ResponseEntity<?> handleAll(
            Exception ex, HttpServletRequest request) {
        // Secondary guard: some ClientAbortExceptions surface wrapped as plain Exception
        if (ex instanceof ClientAbortException
                || ex instanceof AsyncRequestNotUsableException
                || (ex.getCause() instanceof IOException ioEx
                && ioEx.getMessage() != null
                && (ioEx.getMessage().toLowerCase().contains("aborted")
                || ioEx.getMessage().toLowerCase().contains("reset")
                || ioEx.getMessage().toLowerCase().contains("broken pipe")))) {
            log.debug("Client disconnected (caught in catch-all) [{}] {}",
                    request.getMethod(), request.getRequestURI());
            return null;
        }
        log.error("Unhandled exception in API [{}] {}", request.getMethod(), request.getRequestURI(), ex);
        return error(HttpStatus.INTERNAL_SERVER_ERROR,
                ex.getMessage() != null ? ex.getMessage() : "Internal server error");
    }

    // ─── Helper ──────────────────────────────────────────────────────────────

    private ResponseEntity<Map<String, Object>> error(HttpStatus status, String message) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("error",  message);
        body.put("status", status.value());
        return ResponseEntity.status(status).body(body);
    }
}