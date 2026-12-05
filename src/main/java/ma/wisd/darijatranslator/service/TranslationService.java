package ma.wisd.darijatranslator.service;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.json.Json;
import jakarta.json.JsonException;
import jakarta.json.JsonObject;
import ma.wisd.darijatranslator.error.LlmException;
import ma.wisd.darijatranslator.error.LlmFailure;
import ma.wisd.darijatranslator.gateway.LlmGateway;
import ma.wisd.darijatranslator.model.TranslationResult;

import java.io.StringReader;

@ApplicationScoped
public class TranslationService {

    @Inject
    private LlmGateway llmGateway;

    public TranslationResult translate(String text) {
        String answer = llmGateway.generate(DarijaPrompt.INSTRUCTION, text);
        JsonObject json = parse(answer);

        String translation = json.getString("translation", "");
        if (translation.isBlank()) {
            throw new LlmException(LlmFailure.BAD_RESPONSE, "The model returned no translation.");
        }
        String transliteration = json.getString("transliteration", "");
        return new TranslationResult(text, translation, transliteration, llmGateway.modelName());
    }

    private JsonObject parse(String answer) {
        try (var reader = Json.createReader(new StringReader(answer))) {
            return reader.readObject();
        } catch (JsonException e) {
            throw new LlmException(LlmFailure.BAD_RESPONSE, "The model did not return valid JSON.", e);
        }
    }
}
