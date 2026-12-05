package ma.wisd.darijatranslator.security;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.security.enterprise.authentication.mechanism.http.BasicAuthenticationMechanismDefinition;

/** Turns on HTTP Basic authentication (Jakarta Security) for the whole application. */
@BasicAuthenticationMechanismDefinition(realmName = "Darija Translator API")
@ApplicationScoped
public class ApiBasicAuthentication {
}
