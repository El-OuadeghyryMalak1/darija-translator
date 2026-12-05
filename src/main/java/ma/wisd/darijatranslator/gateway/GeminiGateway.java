package ma.wisd.darijatranslator.gateway;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.json.Json;
import jakarta.json.JsonException;
import jakarta.json.JsonObject;
import ma.wisd.darijatranslator.config.TranslatorSettings;
import ma.wisd.darijatranslator.error.LlmException;
import ma.wisd.darijatranslator.error.LlmFailure;

import java.io.IOException;
import java.io.StringReader;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpTimeoutException;
import java.time.Duration;

@ApplicationScoped
public class GeminiGateway implements LlmGateway {

    private static final String BASE_URL =
            "https://generativelanguage.googleapis.com/v1beta/models/";
    private static final Duration CONNECT_TIMEOUT = Duration.ofSeconds(5);
    private static final Duration REQUEST_TIMEOUT = Duration.ofSeconds(30);

    @Inject
    private TranslatorSettings settings;

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(CONNECT_TIMEOUT)
            .build();

    @Override
    public String modelName() {
        return settings.geminiModel();
    }

    @Override
    public String generate(String instruction, String userText) {
        String apiKey = settings.geminiApiKey();
        if (apiKey == null) {
            throw new LlmException(LlmFailure.NOT_CONFIGURED,
                    "GEMINI_API_KEY is not set on the server.");
        }

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(BASE_URL + settings.geminiModel() + ":generateContent"))
                .timeout(REQUEST_TIMEOUT)
                .header("Content-Type", "application/json")
                .header("x-goog-api-key", apiKey)
                .POST(HttpRequest.BodyPublishers.ofString(buildBody(instruction, userText)))
                .build();

        HttpResponse<String> response = send(request);
        checkStatus(response.statusCode());
        return extractText(response.body());
    }

    private String buildBody(String instruction, String userText) {
        return Json.createObjectBuilder()
                .add("systemInstruction", Json.createObjectBuilder()
                        .add("parts", Json.createArrayBuilder()
                                .add(Json.createObjectBuilder().add("text", instruction))))
                .add("contents", Json.createArrayBuilder()
                        .add(Json.createObjectBuilder()
                                .add("role", "user")
                                .add("parts", Json.createArrayBuilder()
                                        .add(Json.createObjectBuilder().add("text", userText)))))
                .add("generationConfig", Json.createObjectBuilder()
                        .add("responseMimeType", "application/json")
                        .add("temperature", 0.2))
                .build()
                .toString();
    }

    private HttpResponse<String> send(HttpRequest request) {
        try {
            return httpClient.send(request, HttpResponse.BodyHandlers.ofString());
        } catch (HttpTimeoutException e) {
            throw new LlmException(LlmFailure.TIMEOUT, "Gemini did not answer in time.", e);
        } catch (IOException e) {
            throw new LlmException(LlmFailure.UNAVAILABLE, "Gemini could not be reached.", e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new LlmException(LlmFailure.UNAVAILABLE, "The call to Gemini was interrupted.", e);
        }
    }

    private void checkStatus(int status) {
        if (status == 200) {
            return;
        }
        if (status == 429) {
            throw new LlmException(LlmFailure.QUOTA_EXCEEDED, "Gemini quota exceeded, try again later.");
        }
        if (status >= 500) {
            throw new LlmException(LlmFailure.UNAVAILABLE, "Gemini is overloaded or unavailable (HTTP " + status + ").");
        }
        throw new LlmException(LlmFailure.BAD_RESPONSE, "Gemini rejected the request (HTTP " + status + ").");
    }

    // Gemini answer: candidates[0].content.parts[0].text
    private String extractText(String body) {
        try (var reader = Json.createReader(new StringReader(body))) {
            JsonObject root = reader.readObject();
            return root.getJsonArray("candidates").getJsonObject(0)
                    .getJsonObject("content")
                    .getJsonArray("parts").getJsonObject(0)
                    .getString("text");
        } catch (JsonException | ClassCastException | NullPointerException | IndexOutOfBoundsException e) {
            throw new LlmException(LlmFailure.BAD_RESPONSE, "Gemini returned an unexpected answer.", e);
        }
    }
}
