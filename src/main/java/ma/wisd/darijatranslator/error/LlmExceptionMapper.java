package ma.wisd.darijatranslator.error;

import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.ext.ExceptionMapper;
import jakarta.ws.rs.ext.Provider;
import ma.wisd.darijatranslator.model.ApiError;

import java.util.logging.Level;
import java.util.logging.Logger;

@Provider
public class LlmExceptionMapper implements ExceptionMapper<LlmException> {

    private static final Logger LOG = Logger.getLogger(LlmExceptionMapper.class.getName());

    @Override
    public Response toResponse(LlmException exception) {
        LlmFailure failure = exception.getFailure();
        LOG.log(Level.WARNING, "LLM call failed: " + failure.code(), exception);
        return Response.status(failure.httpStatus())
                .type(MediaType.APPLICATION_JSON)
                .entity(new ApiError(failure.code(), exception.getMessage()))
                .build();
    }
}
