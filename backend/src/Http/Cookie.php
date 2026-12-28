<?php
declare(strict_types=1);

namespace App\Http;

use App\Session\Store;

final class Cookie
{
    public static function session(string $token): string
    {
        return Store::COOKIE_NAME . '=' . $token . '; Path=/; Max-Age=' . Store::TTL_SECONDS . '; HttpOnly; SameSite=Lax' . self::secure();
    }

    public static function clear(): string
    {
        return Store::COOKIE_NAME . '=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax' . self::secure();
    }

    private static function secure(): string
    {
        return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? '; Secure' : '';
    }
}
