<?php
declare(strict_types=1);

namespace App\Http;

use JsonException;
use stdClass;

final class Request
{
    /** @param array<string, mixed> $body
     *  @param array<string, string> $parameters
     *  @param array<string, string> $cookies
     *  @param array<string, string> $headers
     *  @param array<string, mixed> $query
     */
    public function __construct(
        public readonly string $method,
        public readonly string $path,
        public readonly array $body = [],
        public readonly array $parameters = [],
        public readonly array $cookies = [],
        public readonly array $headers = [],
        public readonly array $query = [],
    ) {
    }

    public static function fromGlobals(): self
    {
        $raw = file_get_contents('php://input');
        $body = [];
        if ($raw !== false && $raw !== '') {
            try {
                $decoded = json_decode($raw, false, 512, JSON_THROW_ON_ERROR);
            } catch (JsonException) {
                throw new HttpException(422, ['message' => 'Invalid JSON body']);
            }
            if (!$decoded instanceof stdClass) {
                throw new HttpException(422, ['message' => 'JSON body must be an object']);
            }
            $body = json_decode($raw, true, 512, JSON_THROW_ON_ERROR);
        }

        $headers = [];
        foreach (getallheaders() ?: [] as $name => $value) {
            $headers[strtolower($name)] = (string) $value;
        }
        return new self(
            strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? 'GET')),
            (string) (parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/'),
            $body,
            [],
            array_map('strval', $_COOKIE),
            $headers,
            $_GET,
        );
    }

    /** @param array<string, string> $parameters */
    public function withParameters(array $parameters): self
    {
        return new self($this->method, $this->path, $this->body, $parameters, $this->cookies, $this->headers, $this->query);
    }

    public function header(string $name): ?string
    {
        return $this->headers[strtolower($name)] ?? null;
    }

    public function cookie(string $name): ?string
    {
        return $this->cookies[$name] ?? null;
    }
}
