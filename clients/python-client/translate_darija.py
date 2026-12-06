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
    400: "Empty or too long text.",
    401: "Invalid username or password.",
    429: "Gemini quota exceeded, try again in a minute.",
}
UNAVAILABLE = "The translation service is unavailable, try again."  # any 5xx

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
        sys.exit('Usage: python translate_darija.py "text to translate"')
    user = os.environ.get("DARIJA_API_USER")
    password = os.environ.get("DARIJA_API_PASSWORD")
    if not user or not password:
        sys.exit("Set the DARIJA_API_USER and DARIJA_API_PASSWORD environment variables.")
    try:
        result = translate(" ".join(sys.argv[1:]), user, password)
    except urllib.error.HTTPError as error:
        if error.code >= 500:
            sys.exit(UNAVAILABLE)
        sys.exit(ERROR_MESSAGES.get(error.code, f"Unexpected error (HTTP {error.code})."))
    except (urllib.error.URLError, TimeoutError):
        sys.exit("Server unreachable: check that WildFly is running.")
    print(result["translation"])
    print(result["transliteration"])


if __name__ == "__main__":
    main()