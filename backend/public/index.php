<?php
declare(strict_types=1);

require __DIR__ . '/../vendor/autoload.php';

use App\Database;
use App\Http\ApiRouter;
use App\Http\HttpException;
use App\Http\Request;
use App\Http\Response;
use App\Log;

$startedAt = microtime(true);
try {
    Database::boot();
    $request = Request::fromGlobals();
    $response = ApiRouter::create()->dispatch($request);
} catch (HttpException $exception) {
    $response = new Response($exception->status, $exception->body);
} catch (Throwable $exception) {
    $response = new Response(500, ['message' => 'Internal server error']);
    Log::error('request failed', ['exception' => $exception::class, 'message' => $exception->getMessage()]);
}

$response->send();
Log::info('http request', [
    'method' => (string) ($_SERVER['REQUEST_METHOD'] ?? 'GET'),
    'path' => (string) (parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/'),
    'status' => $response->status,
    'duration_ms' => (int) round((microtime(true) - $startedAt) * 1000),
    'response_body' => json_encode($response->safeBody(), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
]);
