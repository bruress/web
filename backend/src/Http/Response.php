<?php
declare(strict_types=1);

namespace App\Http;

final class Response
{
    /** @param array<string, mixed> $body
     *  @param array<string, string> $headers
     */
    public function __construct(
        public readonly int $status,
        public readonly array $body,
        public readonly array $headers = [],
    ) {
    }

    public function send(): void
    {
        $encoded = json_encode($this->body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
        http_response_code($this->status);
        header('Content-Type: application/json; charset=utf-8');
        foreach ($this->headers as $name => $value) {
            header("{$name}: {$value}");
        }
        echo $encoded;
    }

    public function safeBody(): array
    {
        return self::redact($this->body);
    }

    private static function redact(array $values): array
    {
        foreach ($values as $name => $value) {
            if (is_string($name) && in_array(strtolower($name), ['csrf_token', 'password', 'password_hash', 'token', 'secret', 'app_key'], true)) {
                $values[$name] = '[redacted]';
            } elseif (is_array($value)) {
                $values[$name] = self::redact($value);
            }
        }
        return $values;
    }
}
