package com.spring.global.error;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.util.Map;

@JsonInclude(JsonInclude.Include.NON_EMPTY)
public record ErrorResponse(
        int status,
        String code,
        String message,
        Map<String, String> fieldErrors
) {

    public static ErrorResponse of(ErrorCode errorCode) {
        return new ErrorResponse(errorCode.getStatus(), errorCode.getCode(), errorCode.getMessage(), null);
    }

    public static ErrorResponse of(ErrorCode errorCode, String customMessage) {
        String msg = (customMessage != null && !customMessage.isBlank())
                ? customMessage
                : errorCode.getMessage();
        return new ErrorResponse(errorCode.getStatus(), errorCode.getCode(), msg, null);
    }

    public static ErrorResponse of(ErrorCode errorCode, String customMessage, Map<String, String> fieldErrors) {
        String msg = (customMessage != null && !customMessage.isBlank())
                ? customMessage
                : errorCode.getMessage();
        return new ErrorResponse(errorCode.getStatus(), errorCode.getCode(), msg, fieldErrors);
    }
}
