<?php
declare(strict_types=1);

namespace App\Session;

use RuntimeException;

final class Csrf
{
    public static function forToken(string $token): string
    {
        $key = getenv('APP_KEY');
        if (!is_string($key) || preg_match('/^[a-f0-9]{64}$/iD', $key) !== 1) {
            throw new RuntimeException('APP_KEY must contain 64 hexadecimal characters');
        }
        return hash_hmac('sha256', "kanban-csrf\0" . $token, hex2bin($key));
    }
}
