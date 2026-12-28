<?php
declare(strict_types=1);

namespace Tests\Unit;

use App\External\CurlHttpClient;
use App\External\ExternalServiceException;
use PHPUnit\Framework\TestCase;

final class ExternalClientTest extends TestCase
{
    public function testRejectsInsecureUrlBeforeMakingRequest(): void
    {
        $this->expectException(ExternalServiceException::class);
        (new CurlHttpClient())->requestJson('GET', 'service', 'lookup', 'http://example.test');
    }

    public function testRejectsBodyOnGet(): void
    {
        $this->expectException(ExternalServiceException::class);
        (new CurlHttpClient())->requestJson('GET', 'service', 'lookup', 'https://example.test', ['x' => 1]);
    }
}
