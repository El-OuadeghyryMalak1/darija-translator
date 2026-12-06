package ma.wisd.darijatranslator.security;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.security.enterprise.credential.UsernamePasswordCredential;
import jakarta.security.enterprise.identitystore.CredentialValidationResult;
import jakarta.security.enterprise.identitystore.IdentityStore;
import ma.wisd.darijatranslator.config.TranslatorSettings;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Set;

@ApplicationScoped
public class ApiUserStore implements IdentityStore {

    public static final String API_ROLE = "api-user";

    @Inject
    private TranslatorSettings settings;

    public CredentialValidationResult validate(UsernamePasswordCredential credential) {
        String expectedUser = settings.apiUsername();
        String expectedPassword = settings.apiPassword();
        if (expectedUser == null || expectedPassword == null) {
            return CredentialValidationResult.INVALID_RESULT;
        }
        boolean userMatches = sameText(credential.getCaller(), expectedUser);
        boolean passwordMatches = sameText(credential.getPasswordAsString(), expectedPassword);
        if (userMatches && passwordMatches) {
            return new CredentialValidationResult(expectedUser, Set.of(API_ROLE));
        }
        return CredentialValidationResult.INVALID_RESULT;
    }

    private boolean sameText(String given, String expected) {
        return MessageDigest.isEqual(
                given.getBytes(StandardCharsets.UTF_8),
                expected.getBytes(StandardCharsets.UTF_8));
    }
}
