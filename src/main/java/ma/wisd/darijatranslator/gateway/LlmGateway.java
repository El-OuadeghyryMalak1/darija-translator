package ma.wisd.darijatranslator.gateway;

public interface LlmGateway {

    String generate(String instruction, String userText);
    String modelName();
}
