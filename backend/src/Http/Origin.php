<?php
declare(strict_types=1);

namespace App\Http;

final class Origin
{
    public static function assertAllowed(Request $request): void
    {
        if ($request->header('sec-fetch-site') === 'cross-site') {
            throw new HttpException(403, ['message' => 'Cross-site request denied']);
        }
        $origin = $request->header('origin');
        if ($origin === null) {
            return;
        }
        $host = $request->header('host') ?? '';
        $scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
        $allowed = [$scheme . '://' . $host];
        $frontend = getenv('FRONTEND_ORIGIN');
        if (is_string($frontend) && $frontend !== '') {
            $allowed[] = $frontend;
        }
        if (!in_array($origin, $allowed, true)) {
            throw new HttpException(403, ['message' => 'Origin denied']);
        }
    }
}
