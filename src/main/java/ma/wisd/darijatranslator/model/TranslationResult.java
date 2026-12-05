package ma.wisd.darijatranslator.model;

public class TranslationResult {

    private final String originalText;
    private final String translation;
    private final String transliteration;
    private final String model;

    public TranslationResult(String originalText, String translation,
                             String transliteration, String model) {
        this.originalText = originalText;
        this.translation = translation;
        this.transliteration = transliteration;
        this.model = model;
    }

    public String getOriginalText() { return originalText; }
    public String getTranslation() { return translation; }
    public String getTransliteration() { return transliteration; }
    public String getModel() { return model; }
}