package ma.wisd.darijatranslator.gateway;

public interface LlmGateway {

    /** Sends an instruction and a text to the model, returns the model's raw text answer. */
    String generate(String instruction, String userText);

    String modelName();
}
