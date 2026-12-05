import base64
import json
import os
import sys
import urllib.error
import urllib.request

BASE_URL = os.environ.get("DARIJA_API_URL", "http://localhost:8080/darija-translator/api")
TIMEOUT_SECONDS = 40

# Same wording in every client (Python, PHP, extension, mobile).
ERROR_MESSAGES = {
    400: "Texte vide ou trop long.",
    401: "Identifiants invalides.",
    429: "Quota Gemini dépassé, réessaie dans une minute.",
    502: "Le service de traduction est indisponible, réessaie.",
    503: "Le service de traduction est indisponible, réessaie.",
    504: "Le service de traduction est indisponible, réessaie.",
}

def translate(text, user, password):
    token = base64.b64encode(f"{user}:{password}".encode("utf-8")).decode("ascii")
    request = urllib.request.Request(
        f"{BASE_URL}/translator/translate",
        data=json.dumps({"text": text}).encode("utf-8"),
        headers={"Content-Type": "application/json", "Authorization": f"Basic {token}"},
        method="POST",
    )
    with urllib.request.urlopen(request, timeout=TIMEOUT_SECONDS) as response:
        return json.load(response)

def main():
    if len(sys.argv) < 2:
        sys.exit('Usage : python translate_darija.py "texte à traduire"')
    user = os.environ.get("DARIJA_API_USER")
    password = os.environ.get("DARIJA_API_PASSWORD")
    if not user or not password:
        sys.exit("Définis DARIJA_API_USER et DARIJA_API_PASSWORD (variables d'environnement).")
    try:
        result = translate(" ".join(sys.argv[1:]), user, password)
    except urllib.error.HTTPError as error:
        sys.exit(ERROR_MESSAGES.get(error.code, f"Erreur inattendue (HTTP {error.code})."))
    except (urllib.error.URLError, TimeoutError):
        sys.exit("Serveur injoignable : vérifie que WildFly tourne.")
    print(result["translation"])
    print(result["transliteration"])


if __name__ == "__main__":
    main()