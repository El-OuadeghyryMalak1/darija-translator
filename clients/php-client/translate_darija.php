<?php

const DEFAULT_BASE_URL = 'http://localhost:8080/darija-translator/api';
const TIMEOUT_SECONDS = 40;

// Same wording in every client (Python, PHP, extension, mobile).
const ERROR_MESSAGES = [
    400 => 'Empty or too long text.',
    401 => 'Invalid username or password.',
    429 => 'Gemini quota exceeded, try again in a minute.',
];
const UNAVAILABLE = 'The translation service is unavailable, try again.'; // any 5xx

function fail(string $message): never
{
    fwrite(STDERR, $message . PHP_EOL);
    exit(1);
}

function translate(string $text, string $user, string $password): array
{
    $payload = json_encode(['text' => $text]);
    if ($payload === false) {
        fail('Unreadable text: use a UTF-8 terminal.');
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
        fail('Server unreachable: check that WildFly is running.');
    }
    $status = curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
    if ($status >= 500) {
        fail(UNAVAILABLE);
    }
    if ($status !== 200) {
        fail(ERROR_MESSAGES[$status] ?? "Unexpected error (HTTP $status).");
    }
    return json_decode($body, true);
}

if ($argc < 2) {
    fail('Usage: php translate_darija.php "text to translate"');
}
$user = getenv('DARIJA_API_USER');
$password = getenv('DARIJA_API_PASSWORD');
if (!$user || !$password) {
    fail("Set the DARIJA_API_USER and DARIJA_API_PASSWORD environment variables.");
}

$result = translate(implode(' ', array_slice($argv, 1)), $user, $password);
echo $result['translation'] . PHP_EOL . $result['transliteration'] . PHP_EOL;