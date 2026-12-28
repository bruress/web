<?php
declare(strict_types=1);

namespace Tests\Support;

use App\Database;
use App\Http\ApiRouter;
use App\Http\HttpException;
use App\Http\Request;
use App\Http\Response;
use App\Http\Router;
use App\Session\Store;
use Illuminate\Database\Capsule\Manager as Capsule;
use PHPUnit\Framework\TestCase;

abstract class ApiTestCase extends TestCase
{
    private Router $router;
    private array $userIds = [];

    protected function setUp(): void
    {
        Database::boot();
        $this->router = ApiRouter::create();
    }

    protected function tearDown(): void
    {
        foreach ($this->userIds as $userId) {
            $boardIds = Capsule::table('boards')->where('owner_id', $userId)->pluck('id')->all();
            if ($boardIds !== []) {
                Capsule::table('cards')->whereIn('board_id', $boardIds)->delete();
                Capsule::table('columns')->whereIn('board_id', $boardIds)->delete();
                Capsule::table('boards')->whereIn('id', $boardIds)->delete();
            }
            Capsule::table('sessions')->where('user_id', $userId)->delete();
            Capsule::table('users')->where('id', $userId)->delete();
        }
    }

    /** @return array{id: int, email: string, password: string, token: string, csrf: string} */
    protected function createUser(): array
    {
        $email = 'test-' . bin2hex(random_bytes(6)) . '@example.test';
        $password = 'SecureTestPass123';
        $response = $this->request('POST', '/api/auth/register', [
            'name' => 'Test User', 'email' => $email, 'password' => $password,
        ]);
        self::assertSame(201, $response->status);
        $id = (int) $response->body['user']['id'];
        $this->userIds[] = $id;
        preg_match('/' . Store::COOKIE_NAME . '=([a-f0-9]{64})/', $response->headers['Set-Cookie'], $match);
        self::assertArrayHasKey(1, $match);
        return ['id' => $id, 'email' => $email, 'password' => $password,
            'token' => $match[1], 'csrf' => $response->body['csrf_token']];
    }

    /** @param ?array{token: string, csrf: string} $user */
    protected function request(string $method, string $path, array $body = [], ?array $user = null, bool $sendCsrf = true): Response
    {
        $cookies = $user === null ? [] : [Store::COOKIE_NAME => $user['token']];
        $headers = $user !== null && $sendCsrf ? ['x-csrf-token' => $user['csrf']] : [];
        try {
            return $this->router->dispatch(new Request($method, $path, $body, [], $cookies, $headers));
        } catch (HttpException $exception) {
            return new Response($exception->status, $exception->body);
        }
    }

    protected function createBoard(array $user): int
    {
        $response = $this->request('POST', '/api/boards', ['title' => 'Board'], $user);
        self::assertSame(201, $response->status);
        return $response->body['board']['id'];
    }

    protected function createColumn(array $user, int $boardId, string $title): int
    {
        $response = $this->request('POST', "/api/boards/{$boardId}/columns", ['title' => $title], $user);
        self::assertSame(201, $response->status);
        return $response->body['column']['id'];
    }

    protected function createCard(array $user, int $boardId, int $columnId, string $title): int
    {
        $response = $this->request('POST', "/api/boards/{$boardId}/cards", ['column_id' => $columnId, 'title' => $title], $user);
        self::assertSame(201, $response->status);
        return $response->body['card']['id'];
    }
}
