<?php
declare(strict_types=1);

namespace Tests\Integration;

use App\External\ExternalServiceException;
use App\External\HttpClient;
use App\External\WeatherProvider;
use App\Http\HttpException;
use App\Http\Request;
use App\Http\Response;
use App\Http\WeatherController;
use App\Session\Auth;
use App\Session\Store;
use Tests\Support\ApiTestCase;

final class WeatherApiTest extends ApiTestCase
{
    public function testWeatherUsesSharedClientAndReturnsNormalizedResult(): void
    {
        $user = $this->createUser();
        $fake = new FakeHttpClient([
            ['results' => [['name' => 'Киров', 'country' => 'Россия', 'latitude' => 58.6, 'longitude' => 49.6]]],
            ['current' => ['temperature_2m' => 2.5, 'relative_humidity_2m' => 75, 'weather_code' => 3, 'time' => '2026-12-28T15:00']],
        ]);
        $response = $this->weather($fake, $user, ['city' => 'Киров']);
        self::assertSame(200, $response->status);
        self::assertSame('Киров', $response->body['weather']['city']);
        self::assertSame(2.5, $response->body['weather']['temperature_c']);
        self::assertCount(2, $fake->calls);
        self::assertSame(['geocode', 'forecast'], array_column($fake->calls, 'operation'));
        self::assertStringContainsString('name=%D0%9A%D0%B8%D1%80%D0%BE%D0%B2', $fake->calls[0]['url']);
    }

    public function testValidationAndAuthenticationStopExternalCall(): void
    {
        $user = $this->createUser();
        $fake = new FakeHttpClient([]);
        self::assertSame(401, $this->weather($fake, null, ['city' => 'Киров'])->status);
        $bad = $this->weather($fake, $user, ['city' => 'x']);
        self::assertSame(422, $bad->status);
        self::assertArrayHasKey('city', $bad->body['errors']);
        self::assertSame([], $fake->calls);
    }

    public function testUnknownCityAndProviderFailureAreControlled(): void
    {
        $user = $this->createUser();
        self::assertSame(404, $this->weather(new FakeHttpClient([['results' => []]]), $user, ['city' => 'Unknowncity'])->status);
        self::assertSame(502, $this->weather(new FakeHttpClient([new ExternalServiceException('offline')]), $user, ['city' => 'Киров'])->status);
        self::assertSame(502, $this->weather(new FakeHttpClient([
            ['results' => [['name' => 'Киров', 'country' => 'Россия', 'latitude' => 58.6, 'longitude' => 49.6]]],
            ['current' => []],
        ]), $user, ['city' => 'Киров'])->status);
    }

    private function weather(FakeHttpClient $client, ?array $user, array $query): Response
    {
        $controller = new WeatherController(new Auth(new Store()), new WeatherProvider($client));
        $cookies = $user === null ? [] : [Store::COOKIE_NAME => $user['token']];
        try {
            return $controller->current(new Request('GET', '/api/weather', [], [], $cookies, [], $query));
        } catch (HttpException $exception) {
            return new Response($exception->status, $exception->body);
        }
    }
}

final class FakeHttpClient implements HttpClient
{
    public array $calls = [];

    public function __construct(private array $responses)
    {
    }

    public function requestJson(string $method, string $provider, string $operation, string $url, ?array $body = null): array
    {
        $this->calls[] = compact('method', 'provider', 'operation', 'url');
        $response = array_shift($this->responses);
        if ($response instanceof ExternalServiceException) {
            throw $response;
        }
        return $response;
    }
}
