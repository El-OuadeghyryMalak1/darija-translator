package ma.wisd.darijatranslator.config;

import jakarta.enterprise.context.ApplicationScoped;

@ApplicationScoped
public class TranslatorSettings {

    public boolean hasApiKey() {
        return geminiApiKey() != null;
    }

    public String geminiApiKey() {
        String value = System.getProperty("GEMINI_API_KEY");
        if (value == null || value.isBlank()) {
            value = System.getenv("GEMINI_API_KEY");
        }
        return (value == null || value.isBlank()) ? null : value.trim();
    }
}