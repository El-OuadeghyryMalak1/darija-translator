package ma.wisd.darijatranslator.service;

import jakarta.enterprise.context.ApplicationScoped;
import ma.wisd.darijatranslator.model.TranslationResult;

@ApplicationScoped
public class TranslationService {

    public TranslationResult translate(String text) {
        // Provisional answer: the real call to Gemini replaces this in the next step.
        return new TranslationResult(text, "(translation pending)", "(pending)", "stub");
    }
}