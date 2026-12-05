<?php

const DEFAULT_BASE_URL = 'http://localhost:8080/darija-translator/api';
const TIMEOUT_SECONDS = 40;

// Same wording in every client (Python, PHP, extension, mobile).
const ERROR_MESSAGES = [
    400 => 'Texte vide ou trop long.',
    401 => 'Identifiants invalides.',
    429 => 'Quota Gemini dépassé, réessaie dans une minute.',
    502 => 'Le service de traduction est indisponible, réessaie.',
    503 => 'Le service de traduction est indisponible, réessaie.',
    504 => 'Le service de traduction est indisponible, réessaie.',
];

function fail(string $message): never
{
    fwrite(STDERR, $message . PHP_EOL);
    exit(1);
}

function translate(string $text, string $user, string $password): array
{
    $payload = json_encode(['text' => $text]);
    if ($payload === false) {
        fail('Texte illisible : utilise un terminal en UTF-8.');
    }

    $curl = curl_init((getenv('DARIJA_API_URL') ?: DEFAULT_BASE_URL) . '/translator/translate');
    curl_setopt_array($curl, [
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => $payload,
        CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
        CURLOPT_HTTPAUTH => CURLAUTH_BASIC,
        CURLOPT_USERPWD => $user . ':' . $password,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => TIMEOUT_SECONDS,
    ]);

    $body = curl_exec($curl);
    if ($body === false) {
        fail('Serveur injoignable : vérifie que WildFly tourne.');
    }
    $status = curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
    if ($status !== 200) {
        fail(ERROR_MESSAGES[$status] ?? "Erreur inattendue (HTTP $status).");
    }
    return json_decode($body, true);
}

if ($argc < 2) {
    fail('Usage : php translate_darija.php "texte à traduire"');
}
$user = getenv('DARIJA_API_USER');
$password = getenv('DARIJA_API_PASSWORD');
if (!$user || !$password) {
    fail("Définis DARIJA_API_USER et DARIJA_API_PASSWORD (variables d'environnement).");
}

$result = translate(implode(' ', array_slice($argv, 1)), $user, $password);
echo $result['translation'] . PHP_EOL . $result['transliteration'] . PHP_EOL;