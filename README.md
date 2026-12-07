# Darija Translator: LLM-powered RESTful Web Service

Mini Project 1 · Master WISD (FSDM Fès) · Pr. El Habib Nfaoui

A Jakarta EE REST service that translates text into **Moroccan Arabic (Darija)** using the **Google Gemini** LLM, secured with **HTTP Basic authentication**, and consumed by four clients: a **Chrome extension** (side panel), a **PHP** client, a **Python** client and a **React Native** mobile app.

<p align="center">
  <img src="docs/overview.png" alt="Overview: four clients call the REST API, which uses Google Gemini" width="900">
</p>

Every translation returns the Darija text in Arabic script plus a Latin transliteration (the way Moroccans write Darija with digits such as 3, 7, 9).

## Demo video

watch the demo here (code walkthrough and live demonstration): **[Watch the demo](https://drive.google.com/file/d/1W9SmDSUNZx8Lw18_zfgK1Lr9PXEXs8VV/view?usp=sharing)**

---

## Contents

1. [Architecture](#architecture)
2. [Repository structure](#repository-structure)
3. [Prerequisites](#prerequisites)
4. [REST service](#rest-service)
5. [Security](#security)
6. [Testing with Postman](#testing-with-postman)
7. [Clients](#clients)
8. [UML diagrams](#uml-diagrams)
9. [Design choices and interpretations of the assignment](#design-choices-and-interpretations-of-the-assignment)
10. [Known limitations](#known-limitations)

---

## Architecture

![Deployment diagram](docs/uml/deployment-diagram.png)

| Part | Technology |
|---|---|
| REST service | Java 21, Jakarta EE 11 (Jakarta REST, CDI, JSON-P / JSON-B, Jakarta Security), Maven, WildFly 42 |
| LLM | Google Gemini API (`generateContent`), default model `gemini-3.5-flash-lite` |
| Chrome extension | Manifest V3, `chrome.sidePanel`, context menu, content script, Web Speech API |
| PHP client | PHP 8 + cURL (command line) |
| Python client | Python 3, standard library only (command line) |
| Mobile app | React Native with Expo (SDK 58), tested on Android with Expo Go |

**How a translation works**

1. A client sends `POST /api/translator/translate` with `{"text": "..."}` and an `Authorization: Basic ...` header.
2. WildFly checks the credentials (Jakarta Security) before the request reaches the resource.
3. `TranslatorResource.translate()` validates the text (not empty, at most 1000 characters).
4. `TranslationService` sends the text with a Darija instruction (`DarijaPrompt`) to the LLM through the `LlmGateway` interface.
5. `GeminiGateway` calls the Gemini API and returns the model's JSON answer.
6. The service returns `originalText`, `translation`, `transliteration` and `model` to the client.

---

## Repository structure

```
darija-translator/
├── pom.xml                         Maven project (WAR)
├── src/main/java/ma/wisd/darijatranslator/
│   ├── DarijaTranslatorApi.java    @ApplicationPath("/api")
│   ├── resource/                   TranslatorResource (health, translate)
│   ├── service/                    TranslationService, DarijaPrompt
│   ├── gateway/                    LlmGateway (interface), GeminiGateway
│   ├── security/                   ApiBasicAuthentication, ApiUserStore
│   ├── error/                      LlmFailure, LlmException, LlmExceptionMapper
│   ├── dto/                        TranslationRequest, TranslationResult, ApiError
│   └── config/                     TranslatorSettings (environment variables)
├── src/main/webapp/WEB-INF/        web.xml (security constraint), jboss-web.xml (context root)
├── clients/
│   ├── chrome-extension/           Manifest V3 extension (side panel)
│   ├── php-client/                 translate_darija.php
│   ├── python-client/              translate_darija.py
│   └── mobile-app/                 React Native (Expo) app
└── docs/
    ├── postman/                    Postman collection and environment template
    ├── screenshots/
    └── uml/                        Class, deployment and sequence diagrams (PlantUML source + PNG)
```

---

## Prerequisites

- JDK 21 and Maven (or the included Maven wrapper `mvnw`)
- WildFly 42 (Jakarta EE 11)
- A Google Gemini API key (free tier, from Google AI Studio)
- Postman (tests)
- Google Chrome (extension)
- PHP 8 with the cURL extension enabled, Python 3
- Node.js 24 LTS and the Expo Go app on an Android phone (mobile app)

---

## REST service

### Configuration

The service reads its settings from **environment variables** or **JVM options** (`-DNAME=value`, which take priority). No secret is stored in the repository.

| Name | Required | Description |
|---|---|---|
| `GEMINI_API_KEY` | yes | Gemini API key |
| `GEMINI_MODEL` | no | Gemini model, default `gemini-3.5-flash-lite` |
| `API_USERNAME` | yes | Username of the API account (Basic authentication) |
| `API_PASSWORD` | yes | Password of the API account |

### Build and run

```bash
./mvnw package            # Windows: mvnw.cmd package
```

Deploy the WAR to WildFly, for example from IntelliJ IDEA (WildFly run configuration, with the four options above in **VM options**), or by copying `target/*.war` to `standalone/deployments` and starting WildFly:

```powershell
standalone.bat -DGEMINI_API_KEY=... -DAPI_USERNAME=... -DAPI_PASSWORD=...
```

The context root is set to `/darija-translator` in `jboss-web.xml`, so the API base URL is:

```
http://localhost:8080/darija-translator/api
```

> **Mobile app only:** by default WildFly listens on `127.0.0.1`. To reach it from a phone on the same Wi-Fi, also add `-Djboss.bind.address=0.0.0.0` and allow port 8080 in the Windows firewall (private network):
> ```powershell
> New-NetFirewallRule -DisplayName "WildFly 8080 dev" -Direction Inbound -Protocol TCP -LocalPort 8080 -Action Allow -Profile Private
> ```

### Endpoints

All endpoints require Basic authentication.

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/translator/health` | Service status and whether the Gemini key is configured |
| `POST` | `/api/translator/translate` | Translates a text into Darija |

**Request**

```http
POST /darija-translator/api/translator/translate
Content-Type: application/json
Authorization: Basic <base64(username:password)>

{"text": "Hello, how are you?"}
```

**Response `200 OK`**

```json
{
  "originalText": "Hello, how are you?",
  "translation": "سلام، كي داير؟",
  "transliteration": "Salam, ki dayr?",
  "model": "gemini-3.5-flash-lite"
}
```

**Health `200 OK`**

```json
{"status": "UP", "geminiKeyConfigured": true}
```

### Errors

Errors are returned as JSON `{"code": "...", "message": "..."}`, except `401`, whose body is produced by WildFly.

| HTTP | Code | When |
|---|---|---|
| 400 | `EMPTY_TEXT` | Missing or blank `text` |
| 400 | `TEXT_TOO_LONG` | More than 1000 characters |
| 401 | (none) | Missing or wrong credentials |
| 429 | `QUOTA_EXCEEDED` | Gemini free-tier quota reached |
| 502 | `LLM_BAD_RESPONSE` | Gemini rejected the request or returned an unexpected answer |
| 503 | `LLM_NOT_CONFIGURED` | `GEMINI_API_KEY` is not set |
| 503 | `LLM_UNAVAILABLE` | Gemini unreachable, overloaded or too slow (30 s timeout) |

---

## Security

The API is protected with **Jakarta Security** (built on Jakarta Authentication):

- `ApiBasicAuthentication` enables the HTTP Basic mechanism (`@BasicAuthenticationMechanismDefinition`).
- `ApiUserStore` is an `IdentityStore` that checks the credentials against `API_USERNAME` / `API_PASSWORD` (constant-time comparison) and gives the `api-user` role.
- `web.xml` requires the `api-user` role on `/api/*`, so a request without valid credentials gets `401` and never reaches the resource.

---

## Testing with Postman

1. Import `docs/postman/darija-translator.postman_collection.json` and `docs/postman/darija-local.postman_environment.json`.
2. In the **darija-local** environment, set `apiUser` and `apiPassword`.
3. Run the collection: 5 requests, 12 tests (health, translation, empty text → 400, text too long → 400, no credentials → 401).

![Postman runner: 5 requests, 12 tests passed](docs/screenshots/postman-runner.png)

---

## Clients

All clients use the same contract and handle the same errors (empty or too long text, invalid credentials, Gemini quota, service unavailable, server unreachable). All user interfaces and messages are in English.

### Chrome extension (`clients/chrome-extension`)

<p align="center">
  <img src="docs/screenshots/extension-selection.png" alt="Chrome extension: selected text translated in the side panel" width="720">
</p>

To install it, open `chrome://extensions`, enable **Developer mode**, click **Load unpacked** and select `clients/chrome-extension`. Then open the side panel (extension icon), expand **Connection settings** and enter the API URL (default `http://localhost:8080/darija-translator/api`), username and password.

A text can be translated in several ways:

- With the side panel open, select text on any web page: it is copied into the panel and translated automatically, without a right-click. The same text is not translated twice.
- Select text, right-click and choose **Translate to Darija**; the side panel opens with the text pasted and translated.
- Type a text in the panel and click **Translate to Darija**.
- **Voice translation:** click the **microphone** button and speak in English; the text is recognized, translated and read aloud. The first time, a small window asks for microphone access and closes itself once access is allowed.
- The **speaker** button next to the translation reads it aloud.

Files: `manifest.json`, `background.js` (context menu, side panel), `content.js` (selection detection), `sidepanel.html/.css/.js` (interface and API calls), `permission.html/.js` (microphone access).

### Python client (`clients/python-client`)

```powershell
$env:DARIJA_API_USER = "your-username"
$env:DARIJA_API_PASSWORD = "your-password"
# optional: $env:DARIJA_API_URL = "http://localhost:8080/darija-translator/api"
python clients/python-client/translate_darija.py "Hello, how are you?"
```

### PHP client (`clients/php-client`)

Same environment variables as the Python client. The cURL extension must be enabled in `php.ini`.

```powershell
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8   # display Arabic in PowerShell
php clients/php-client/translate_darija.php "Hello, how are you?"
```

### Mobile app (`clients/mobile-app`)

<p align="center">
  <img src="docs/screenshots/mobile-app.jpeg" alt="Mobile app" width="280">
</p>

```powershell
cd clients/mobile-app
npm install
Copy-Item config.example.js config.js   # then set your PC's IP address and the API credentials
npx expo start
```

Scan the QR code with **Expo Go** on an Android phone connected to the same Wi-Fi as the PC. After a translation, tap the **speaker** button to hear it (the phone's text-to-speech engine, `expo-speech`). `config.js` is ignored by Git, so the credentials stay on your computer. WildFly must be started with `-Djboss.bind.address=0.0.0.0` (see [REST service](#rest-service)).

---

## UML diagrams

| Diagram | Image | Source |
|---|---|---|
| Class diagram (REST service) | [class-diagram.png](docs/uml/class-diagram.png) | [class-diagram.puml](docs/uml/class-diagram.puml) |
| Deployment diagram | [deployment-diagram.png](docs/uml/deployment-diagram.png) | [deployment-diagram.puml](docs/uml/deployment-diagram.puml) |
| Sequence diagram (translating a text, optional) | [sequence-diagram.png](docs/uml/sequence-diagram.png) | [sequence-diagram.puml](docs/uml/sequence-diagram.puml) |

![Class diagram](docs/uml/class-diagram.png)

![Sequence diagram](docs/uml/sequence-diagram.png)

The diagrams are written in PlantUML and exported to PNG (`java -jar plantuml.jar -tpng docs/uml/*.puml`, or the PlantUML plugin of IntelliJ IDEA).

---

## Design choices and interpretations of the assignment

- **"Secure using Jakarta Authentication":** implemented with Jakarta Security's HTTP Basic mechanism and a custom `IdentityStore`. Jakarta Security is built on the Jakarta Authentication SPI, and it needs no server-specific configuration in WildFly.
- **LLM access through an interface (`LlmGateway`):** the service does not depend on Gemini directly, so another provider (for example a local model) could be added as a new implementation.
- The React Native app is built with Expo, which allows running it on a real phone without Android Studio or Xcode. It was tested on Android; Expo Go on iPhone requires signing in to an Expo account.
- **Optional features implemented:** read aloud (Chrome extension and mobile app) and voice translation with speech recognition (Chrome extension). Not implemented: local LLM and embedded container.
- The API account and the Gemini key are never stored in the code. They come from environment variables (server, PHP, Python), Chrome storage (extension) or a Git-ignored `config.js` (mobile).

---

## Known limitations

- **Basic authentication over HTTP:** credentials are only Base64-encoded, not encrypted. Acceptable for a local or private network; HTTPS would be needed in production.
- **Credentials stored in clear** in the extension (`chrome.storage.local`) and in the mobile `config.js`.
- The Gemini free tier allows only a few requests per minute, so quickly repeated translations can return `429`.
- Chrome does not allow an extension to open its side panel without a user action, so the panel must be opened once (icon or right-click) before automatic translation works.
- **Read aloud** needs an Arabic voice: in Chrome on Windows, the Arabic voices installed in the system settings may not be listed; on Android, the phone's text-to-speech engine is used. There is no Darija-specific voice.
- **Voice recognition** uses Chrome's online speech service (Google) and needs microphone access.
- On mobile, the phone and the PC must be on the same Wi-Fi, and the PC's IP address in `config.js` must be updated if it changes.

---

## Author

Malak El-Ouadeghyry, Master WISD (Web Intelligence et Science des Données), Faculté des Sciences Dhar El Mahraz, Fès.
