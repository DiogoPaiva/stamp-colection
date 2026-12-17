<?php
declare(strict_types=1);

$basePath = $_SERVER['APP_BASE_PATH'] ?? '';
if ($basePath === '') {
    $environmentBasePath = getenv('APP_BASE_PATH');
    $basePath = is_string($environmentBasePath) ? $environmentBasePath : '';
}
$basePath = '/' . trim($basePath, '/');
if ($basePath === '/') {
    $basePath = '';
}
define('APP_BASE_PATH', $basePath);

require dirname(__DIR__) . '/src/Database.php';
require dirname(__DIR__) . '/src/CatalogApi.php';
require dirname(__DIR__) . '/src/BrowseApi.php';
require dirname(__DIR__) . '/src/CollectionApi.php';
require dirname(__DIR__) . '/src/ImportApi.php';

function appUrl(string $path): string
{
    return APP_BASE_PATH . '/' . ltrim($path, '/');
}

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function respond(array $payload, int $status = 200): never
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
if (APP_BASE_PATH !== '' && ($path === APP_BASE_PATH || str_starts_with($path, APP_BASE_PATH . '/'))) {
    $path = substr($path, strlen(APP_BASE_PATH)) ?: '/';
}

if (!in_array($method, ['GET', 'POST', 'PUT', 'DELETE'], true)) {
    header('Allow: GET, POST, PUT, DELETE');
    respond(['error' => ['code' => 'method_not_allowed', 'message' => 'Método não permitido.']], 405);
}

try {
    $pdo = Database::connection();

    if ($path === '/api/v1/health' && $method === 'GET') {
        $pdo->query('SELECT 1');
        respond(['data' => ['status' => 'ok', 'database' => 'connected']]);
    }

    if ($path === '/api/v1/collection/stats' && $method === 'GET') {
        $stats = $pdo->query("SELECT
            COUNT(DISTINCT CASE WHEN entry_status = 'owned' THEN stamp_id END) AS owned_count,
            COALESCE(SUM(CASE WHEN entry_status = 'owned' THEN quantity ELSE 0 END), 0) AS owned_quantity,
            COUNT(DISTINCT CASE WHEN entry_status = 'wanted' THEN stamp_id END) AS wanted_count,
            SUM(CASE WHEN ce.entry_status = 'owned' THEN ce.quantity * s.collector_value END) AS collector_value,
            COUNT(DISTINCT CASE WHEN ce.entry_status = 'owned' AND s.collector_value IS NOT NULL THEN ce.stamp_id END) AS collector_valued_count,
            SUM(CASE WHEN ce.entry_status = 'owned' THEN ce.quantity * s.catalogue_value END) AS catalogue_value,
            COUNT(DISTINCT CASE WHEN ce.entry_status = 'owned' AND s.catalogue_value IS NOT NULL THEN ce.stamp_id END) AS catalogue_valued_count
            FROM collection_entry ce
            INNER JOIN stamp s ON s.id = ce.stamp_id")->fetch();
        foreach (['owned_count', 'owned_quantity', 'wanted_count', 'collector_valued_count', 'catalogue_valued_count'] as $key) {
            $stats[$key] = (int) $stats[$key];
        }
        respond(['data' => $stats]);
    }

    if ($path === '/api/v1/catalogue/stats' && $method === 'GET') {
        $stats = $pdo->query("SELECT
            (SELECT COUNT(*) FROM issue) AS issue_count,
            (SELECT COUNT(*) FROM stamp) AS stamp_count,
            (SELECT COUNT(DISTINCT stamp_id) FROM collection_entry WHERE entry_status = 'owned') AS owned_count,
            (SELECT COUNT(*) FROM stamp s WHERE NOT EXISTS (
                SELECT 1 FROM collection_entry c WHERE c.stamp_id = s.id AND c.entry_status = 'owned'
            )) AS missing_count")->fetch();
        foreach ($stats as $key => $value) {
            $stats[$key] = (int) $value;
        }
        respond(['data' => $stats]);
    }

    if (handleBrowseRoute($pdo, $method, $path)) {
        exit;
    }
    handleCatalogRoute($pdo, $method, $path);
    handleCollectionRoute($pdo, $method, $path);
    handleImportRoute($pdo, $method, $path);
    respond(['error' => ['code' => 'not_found', 'message' => 'Endpoint não encontrado.']], 404);
} catch (InvalidArgumentException $exception) {
    respond(['error' => ['code' => 'invalid_input', 'message' => $exception->getMessage()]], 400);
} catch (PDOException $exception) {
    if ($exception->getCode() === '23000') {
        respond(['error' => ['code' => 'conflict', 'message' => 'O registo já existe ou está associado a outros registos.']], 409);
    }
    error_log((string) $exception);
    respond(['error' => ['code' => 'server_error', 'message' => 'Não foi possível concluir o pedido.']], 500);
} catch (Throwable $exception) {
    error_log((string) $exception);
    respond(['error' => ['code' => 'server_error', 'message' => 'Não foi possível concluir o pedido.']], 500);
}
