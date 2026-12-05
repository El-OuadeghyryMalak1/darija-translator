package ma.wisd.darijatranslator.config;

import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class TranslatorSettings {

    private static final String DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";

    public boolean hasApiKey() {
        return geminiApiKey() != null;
    }

    public String geminiApiKey() {
        return read("GEMINI_API_KEY");
    }

    public String apiUsername() {
        return read("API_USERNAME");
    }

    public String apiPassword() {
        return read("API_PASSWORD");
    }

    public String geminiModel() {
        String model = read("GEMINI_MODEL");
        return model != null ? model : DEFAULT_GEMINI_MODEL;
    }

    // A JVM option (-DNAME=value) wins over an environment variable.
    private String read(String name) {
        String value = System.getProperty(name);
        if (value == null || value.isBlank()) {
            value = System.getenv(name);
        }
        return (value == null || value.isBlank()) ? null : value.trim();
    }
}
