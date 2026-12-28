<?php
declare(strict_types=1);

namespace Tests\Unit;

use App\Http\Request;
use App\Http\Response;
use App\Http\Router;
use PHPUnit\Framework\TestCase;

final class HttpTest extends TestCase
{
    public function testRouterParametersAndMethodErrors(): void
    {
        $router = new Router();
        $router->add('GET', '/items/{itemId}', static fn (Request $request): Response => new Response(200, ['id' => $request->parameters['itemId']]));
        self::assertSame(['id' => '7'], $router->dispatch(new Request('GET', '/items/7'))->body);
        self::assertSame(405, $router->dispatch(new Request('POST', '/items/7'))->status);
        self::assertSame(404, $router->dispatch(new Request('GET', '/other'))->status);
    }

    public function testLogSafeBodyRedactsNestedSecrets(): void
    {
        $response = new Response(200, ['csrf_token' => 'abc', 'nested' => ['password' => 'xyz'], 'title' => 'Visible']);
        self::assertSame('[redacted]', $response->safeBody()['csrf_token']);
        self::assertSame('[redacted]', $response->safeBody()['nested']['password']);
        self::assertSame('Visible', $response->safeBody()['title']);
    }

    public function testRouteParametersPreserveQueryParameters(): void
    {
        $request = new Request('GET', '/api/weather', [], [], [], [], ['city' => 'Киров']);
        self::assertSame('Киров', $request->withParameters(['id' => '1'])->query['city']);
    }
}
