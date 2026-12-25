<?php
/**
 * Weiterleitung für die Wurzelwerk-Web-App: holt Warnungen (warnung.bund.de) und Pegel
 * (pegelonline.wsv.de), falls deren Server direkte Abrufe aus dem Browser nicht erlauben.
 *
 * - Nur die unten aufgeführten Adressen sind erlaubt, alles andere wird abgelehnt.
 * - Es wird nichts gespeichert oder protokolliert; die IP-Adresse des Nutzers wird nicht weitergegeben.
 */
declare(strict_types=1);
ini_set('display_errors', '0');

const MAX_BYTES = 8000000;
const ERLAUBT = [
    '~^https://warnung\.bund\.de/api31/dashboard/\d{12}\.json$~D',
    '~^https://warnung\.bund\.de/api31/warnings/(?:[A-Za-z0-9._:-]|%(?!2F|5C|2E|00)[0-9A-F]{2}){1,200}\.json$~Di',
    '~^https://www\.pegelonline\.wsv\.de/webservices/rest-api/v2/stations\.json\?[A-Za-z0-9=&%.,_\~!\'()*+-]{1,400}$~D',
    '~^https://www\.pegelonline\.wsv\.de/webservices/rest-api/v2/stations/[0-9a-f-]{36}/W\.json\?[A-Za-z=&]{1,100}$~D',
];

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function ende(int $code, string $text): void
{
    http_response_code($code);
    echo json_encode(['fehler' => $text], JSON_UNESCAPED_UNICODE);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') ende(405, 'Nur POST');
// Nur Aufrufe aus der eigenen Web-App
$site = $_SERVER['HTTP_SEC_FETCH_SITE'] ?? '';
if ($site !== '' && $site !== 'same-origin') ende(403, 'Nicht erlaubt');

$url = $_POST['url'] ?? '';
if (!is_string($url) || strlen($url) > 700) ende(400, 'Ungültige Adresse');
$ok = false;
foreach (ERLAUBT as $muster) {
    if (preg_match($muster, $url) === 1) { $ok = true; break; }
}
if (!$ok) ende(400, 'Ungültige Adresse');
if (!function_exists('curl_init')) ende(501, 'PHP-Erweiterung curl fehlt');

$daten = '';
$ch = curl_init($url);
curl_setopt_array($ch, [
    CURLOPT_FOLLOWLOCATION => false,
    CURLOPT_PROTOCOLS => CURLPROTO_HTTPS,
    CURLOPT_CONNECTTIMEOUT => 6,
    CURLOPT_TIMEOUT => 15,
    CURLOPT_ENCODING => '',
    CURLOPT_USERAGENT => 'Wurzelwerk-Web (+https://wurzelwerk-app.de)',
    CURLOPT_HTTPHEADER => ['Accept: application/json'],
    CURLOPT_WRITEFUNCTION => function ($ch, string $teil) use (&$daten): int {
        $daten .= $teil;
        return strlen($daten) > MAX_BYTES ? 0 : strlen($teil);
    },
]);
$fertig = curl_exec($ch);
$status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);

if ($fertig === false) ende(502, 'Quelle nicht erreichbar');
if ($status !== 200) ende($status === 404 ? 404 : 502, 'Quelle antwortet mit ' . $status);
json_decode($daten);
if (json_last_error() !== JSON_ERROR_NONE) ende(502, 'Unerwartete Antwort');
echo $daten;
