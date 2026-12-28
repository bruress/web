<?php
declare(strict_types=1);

require __DIR__ . '/../vendor/autoload.php';

use App\Database;
use App\Http\RootController;
use App\Http\Router;
use App\Log;

$startedAt = microtime(true);
$status = 200;
try {
    Database::boot();
    $router = new Router();
    $router->add('GET', '/', new RootController());
    $result = $router->dispatch(
        (string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'),
        (string) (parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/'),
    );
    $status = $result['status'];
    $payload = $result['body'];
} catch (Throwable $exception) {
    $status = 500;
    $payload = ['message' => 'Internal server error'];
    Log::error('request failed', ['exception' => $exception::class, 'message' => $exception->getMessage()]);
}

$body = json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
http_response_code($status);
header('Content-Type: application/json; charset=utf-8');
Log::info('http request', [
    'method' => (string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'),
    'path' => (string) (parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/'),
    'status' => $status,
    'duration_ms' => (int) round((microtime(true) - $startedAt) * 1000),
    'response_body' => $body,
]);
echo $body;
