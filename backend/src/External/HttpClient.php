<?php
declare(strict_types=1);

namespace App\External;

interface HttpClient
{
    /** @return array<string, mixed> */
    public function requestJson(string $method, string $provider, string $operation, string $url, ?array $body = null): array;
}
