package ma.wisd.darijatranslator.security;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.security.enterprise.authentication.mechanism.http.BasicAuthenticationMechanismDefinition;

@BasicAuthenticationMechanismDefinition(realmName = "Darija Translator API")
@ApplicationScoped
public class ApiBasicAuthentication {
}
