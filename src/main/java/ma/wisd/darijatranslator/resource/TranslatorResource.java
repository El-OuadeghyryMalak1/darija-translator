package ma.wisd.darijatranslator.resource;
import jakarta.inject.Inject;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import ma.wisd.darijatranslator.config.TranslatorSettings;
import ma.wisd.darijatranslator.dto.ApiError;
import ma.wisd.darijatranslator.dto.TranslationRequest;
import ma.wisd.darijatranslator.dto.TranslationResult;
import ma.wisd.darijatranslator.service.TranslationService;

@Path("/translator")
public class TranslatorResource {

    private static final int MAX_TEXT_LENGTH = 1000;

    @Inject
    private TranslationService translationService;

    @Inject
    private TranslatorSettings settings;

    @GET
    @Path("/health")
    @Produces(MediaType.APPLICATION_JSON)
    public String health() {
        return "{\"status\":\"UP\",\"geminiKeyConfigured\":" + settings.hasApiKey() + "}";
    }

    @POST
    @Path("/translate")
    @Consumes(MediaType.APPLICATION_JSON)
    @Produces(MediaType.APPLICATION_JSON)
    public Response translate(TranslationRequest request) {
        if (request == null || request.getText() == null || request.getText().isBlank()) {
            return badRequest("EMPTY_TEXT", "The 'text' field is required.");
        }
        String text = request.getText().strip();
        if (text.length() > MAX_TEXT_LENGTH) {
            return badRequest("TEXT_TOO_LONG",
                    "The text must not exceed " + MAX_TEXT_LENGTH + " characters.");
        }
        TranslationResult result = translationService.translate(text);
        return Response.ok(result).build();
    }

    private Response badRequest(String code, String message) {
        return Response.status(Response.Status.BAD_REQUEST)
                .entity(new ApiError(code, message))
                .build();
    }
}