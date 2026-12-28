<?php
declare(strict_types=1);

namespace App\External;

use App\Log;
use App\Metrics;
use CurlHandle;

final class CurlHttpClient implements HttpClient
{
    public function requestJson(string $method, string $provider, string $operation, string $url, ?array $body = null): array
    {
        if (!str_starts_with($url, 'https://')) {
            throw new ExternalServiceException('External URL must use HTTPS');
        }
        $method = strtoupper($method);
        if (!in_array($method, ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'], true) || ($method === 'GET' && $body !== null)) {
            throw new ExternalServiceException('Unsupported external request');
        }
        $started = microtime(true);
        $outcome = 'network_error';
        $status = 0;
        $body = '';
        $handle = curl_init($url);
        if (!$handle instanceof CurlHandle) {
            throw new ExternalServiceException('Unable to start external request');
        }
        $headers = ['Accept: application/json'];
        $options = [
            CURLOPT_RETURNTRANSFER => false,
            CURLOPT_FOLLOWLOCATION => false,
            CURLOPT_CONNECTTIMEOUT => 2,
            CURLOPT_TIMEOUT => 5,
            CURLOPT_CUSTOMREQUEST => $method,
            CURLOPT_USERAGENT => 'kanban-vyatsu/1.0',
            CURLOPT_WRITEFUNCTION => static function (CurlHandle $curl, string $chunk) use (&$body): int {
                if (strlen($body) + strlen($chunk) > 262144) {
                    return 0;
                }
                $body .= $chunk;
                return strlen($chunk);
            },
        ];
        if ($body !== null) {
            $headers[] = 'Content-Type: application/json';
            $options[CURLOPT_POSTFIELDS] = json_encode($body, JSON_THROW_ON_ERROR);
        }
        $options[CURLOPT_HTTPHEADER] = $headers;
        curl_setopt_array($handle, $options);
        try {
            if (curl_exec($handle) === false) {
                throw new ExternalServiceException('External service unavailable');
            }
            $status = curl_getinfo($handle, CURLINFO_RESPONSE_CODE);
            if ($status < 200 || $status >= 300) {
                $outcome = 'http_error';
                throw new ExternalServiceException('External service returned an error');
            }
            $decoded = json_decode($body, true);
            if (!is_array($decoded) || array_is_list($decoded)) {
                $outcome = 'invalid_response';
                throw new ExternalServiceException('External service returned invalid JSON');
            }
            $outcome = 'success';
            return $decoded;
        } finally {
            unset($handle);
            $duration = microtime(true) - $started;
            $context = ['provider' => $provider, 'operation' => $operation, 'method' => $method, 'status' => $status,
                'outcome' => $outcome, 'duration_ms' => (int) round($duration * 1000)];
            $outcome === 'success' ? Log::info('outbound http request', $context) : Log::error('outbound http request failed', $context);
            Metrics::outboundRequest($provider, $operation, $outcome, $duration);
        }
    }
}
