<?php
declare(strict_types=1);

require __DIR__ . '/../vendor/autoload.php';

use App\Database;
use App\Log;
use App\Models\User;

$startedAt = microtime(true);
$status = 200;
try {
    Database::boot();
    $payload = ['service' => 'kanban-api', 'users_count' => User::query()->count()];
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
