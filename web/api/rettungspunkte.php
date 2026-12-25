<?php
/**
 * Gibt die aktuelle GPX-Datei der KWF-Rettungspunkte (CC BY-ND 4.0) unverändert weiter, weil Browser
 * sie nicht direkt beim KWF laden dürfen. Nimmt keine Adressen entgegen und speichert nichts.
 *   ?info=1  liefert nur die Versionsnummer
 */
declare(strict_types=1);
ini_set('display_errors', '0');
ini_set('zlib.output_compression', '0');

const SEITE = 'https://kwf2020.kwf-online.de/rettungspunkte-download-ja/';
const ERSATZ = 'https://docs.rettungspunkte-forst.de/KWF_RP_V2_21_GPX.zip';
const MAX_ZIP = 40000000;

header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function ende(int $code, string $text): void
{
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['fehler' => $text], JSON_UNESCAPED_UNICODE);
    exit;
}

function laden(string $url, int $max, int $sekunden): ?string
{
    $daten = '';
    $ch = curl_init($url);
    curl_setopt_array($ch, [
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_PROTOCOLS => CURLPROTO_HTTPS,
        CURLOPT_CONNECTTIMEOUT => 6,
        CURLOPT_TIMEOUT => $sekunden,
        CURLOPT_USERAGENT => 'Wurzelwerk-Web (+https://wurzelwerk-app.de)',
        CURLOPT_WRITEFUNCTION => function ($ch, string $teil) use (&$daten, $max): int {
            $daten .= $teil;
            return strlen($daten) > $max ? 0 : strlen($teil);
        },
    ]);
    $ok = curl_exec($ch) !== false && (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE) === 200;
    return $ok ? $daten : null;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') ende(405, 'Nur GET');
$site = $_SERVER['HTTP_SEC_FETCH_SITE'] ?? '';
if ($site !== '' && $site !== 'same-origin') ende(403, 'Nicht erlaubt');
if (!function_exists('curl_init')) ende(501, 'PHP-Erweiterung curl fehlt');

$url = ERSATZ;
$html = laden(SEITE, 3000000, 12);
if ($html !== null && preg_match('~https://docs\.rettungspunkte-forst\.de/KWF_RP_V\d{1,3}_\d{1,3}_GPX\.zip~', $html, $m)) $url = $m[0];
preg_match('~_V(\d+)_(\d+)_~', $url, $v);
$version = $v[1] . '.' . $v[2];

if (isset($_GET['info'])) {
    // Ohne erreichbare KWF-Seite keine Aussage über neue Ausgaben machen
    if ($html === null) ende(502, 'Quelle nicht erreichbar');
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['version' => $version]);
    exit;
}

$zip = laden($url, MAX_ZIP, 60);
if ($zip === null || substr($zip, 0, 2) !== 'PK') ende(502, 'Quelle nicht erreichbar');
header('Content-Type: application/zip');
header('X-Version: ' . $version);
header('Content-Length: ' . strlen($zip));
echo $zip;
