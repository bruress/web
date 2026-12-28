<?php
declare(strict_types=1);

namespace App\Session;

use App\Database;
use DateTimeImmutable;
use DateTimeZone;
use Illuminate\Database\Capsule\Manager as Capsule;
use Throwable;

final class Store
{
    public const COOKIE_NAME = 'trello_session';
    public const TTL_SECONDS = 604800;

    public function issue(int $userId): string
    {
        Database::boot();
        $token = bin2hex(random_bytes(32));
        $now = new DateTimeImmutable('now', new DateTimeZone('UTC'));
        Capsule::table('sessions')->insert([
            'token_hash' => hash('sha256', $token),
            'user_id' => $userId,
            'created_at' => $now,
            'last_activity_at' => $now,
            'expires_at' => $now->modify('+' . self::TTL_SECONDS . ' seconds'),
        ]);
        return $token;
    }

    public function open(string $token): ?Lease
    {
        if (preg_match('/^[a-f0-9]{64}$/D', $token) !== 1) {
            return null;
        }

        Database::boot();
        $connection = Capsule::connection();
        $connection->beginTransaction();
        try {
            $hash = hash('sha256', $token);
            $session = $connection->table('sessions')->where('token_hash', $hash)->lockForUpdate()->first();
            $now = new DateTimeImmutable('now', new DateTimeZone('UTC'));
            if ($session === null) {
                $connection->commit();
                return null;
            }
            if (new DateTimeImmutable($session->expires_at) <= $now) {
                $connection->table('sessions')->where('token_hash', $hash)->delete();
                $connection->commit();
                return null;
            }
            $connection->table('sessions')->where('token_hash', $hash)->update([
                'last_activity_at' => $now,
                'expires_at' => $now->modify('+' . self::TTL_SECONDS . ' seconds'),
            ]);
            return new Lease($connection, (int) $session->user_id, $hash);
        } catch (Throwable $exception) {
            $connection->rollBack();
            throw $exception;
        }
    }

    public function cleanup(): int
    {
        Database::boot();
        return Capsule::table('sessions')->where('expires_at', '<=', new DateTimeImmutable('now', new DateTimeZone('UTC')))->delete();
    }
}
