<?php
declare(strict_types=1);

namespace App\Http;

use App\External\CurlHttpClient;
use App\External\WeatherProvider;
use App\Session\Auth;
use App\Session\Store;

final class ApiRouter
{
    public static function create(): Router
    {
        $router = new Router();
        $root = new RootController();
        $store = new Store();
        $auth = new AuthController($store);
        $sessions = new Auth($store);
        $boards = new BoardController($sessions);
        $columns = new ColumnController($sessions);
        $cards = new CardController($sessions);
        $weather = new WeatherController($sessions, new WeatherProvider(new CurlHttpClient()));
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
        $router->add('GET', '/api/weather', [$weather, 'current']);
        return $router;
    }
}
