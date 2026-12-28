<?php
declare(strict_types=1);

require __DIR__ . '/../vendor/autoload.php';

use App\Database;
use App\Http\AuthController;
use App\Http\BoardController;
use App\Http\CardController;
use App\Http\ColumnController;
use App\Http\HttpException;
use App\Http\Request;
use App\Http\Response;
use App\Http\RootController;
use App\Http\Router;
use App\Log;
use App\Session\Auth;
use App\Session\Store;

$startedAt = microtime(true);
try {
    Database::boot();
    $request = Request::fromGlobals();
    $router = new Router();
    $root = new RootController();
    $store = new Store();
    $auth = new AuthController($store);
    $sessions = new Auth($store);
    $boards = new BoardController($sessions);
    $columns = new ColumnController($sessions);
    $cards = new CardController($sessions);
    $router->add('GET', '/', [$root, 'index']);
    $router->add('POST', '/api/auth/register', [$auth, 'register']);
    $router->add('POST', '/api/auth/login', [$auth, 'login']);
    $router->add('POST', '/api/auth/logout', [$auth, 'logout']);
    $router->add('GET', '/api/users/me', [$auth, 'me']);
    $router->add('GET', '/api/boards', [$boards, 'list']);
    $router->add('POST', '/api/boards', [$boards, 'create']);
    $router->add('GET', '/api/boards/{boardId}', [$boards, 'show']);
    $router->add('PATCH', '/api/boards/{boardId}', [$boards, 'update']);
    $router->add('DELETE', '/api/boards/{boardId}', [$boards, 'delete']);
    $router->add('GET', '/api/boards/{boardId}/columns', [$columns, 'list']);
    $router->add('POST', '/api/boards/{boardId}/columns', [$columns, 'create']);
    $router->add('GET', '/api/boards/{boardId}/columns/{columnId}', [$columns, 'show']);
    $router->add('PATCH', '/api/boards/{boardId}/columns/{columnId}', [$columns, 'update']);
    $router->add('DELETE', '/api/boards/{boardId}/columns/{columnId}', [$columns, 'delete']);
    $router->add('POST', '/api/boards/{boardId}/columns/{columnId}/move', [$columns, 'move']);
    $router->add('GET', '/api/boards/{boardId}/cards', [$cards, 'list']);
    $router->add('POST', '/api/boards/{boardId}/cards', [$cards, 'create']);
    $router->add('GET', '/api/boards/{boardId}/cards/{cardId}', [$cards, 'show']);
    $router->add('PATCH', '/api/boards/{boardId}/cards/{cardId}', [$cards, 'update']);
    $router->add('DELETE', '/api/boards/{boardId}/cards/{cardId}', [$cards, 'delete']);
    $response = $router->dispatch($request);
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
