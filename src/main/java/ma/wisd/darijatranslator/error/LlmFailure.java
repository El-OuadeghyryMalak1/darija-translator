package ma.wisd.darijatranslator.error;

public enum LlmFailure {

    NOT_CONFIGURED("LLM_NOT_CONFIGURED", 503),
    QUOTA_EXCEEDED("QUOTA_EXCEEDED", 429),
    UNAVAILABLE("LLM_UNAVAILABLE", 503),
    TIMEOUT("LLM_TIMEOUT", 504),
    BAD_RESPONSE("LLM_BAD_RESPONSE", 502);

    private final String code;
    private final int httpStatus;

    LlmFailure(String code, int httpStatus) {
        this.code = code;
        this.httpStatus = httpStatus;
    }

    public String code() {
        return code;
    }

    public int httpStatus() {
        return httpStatus;
    }
}
