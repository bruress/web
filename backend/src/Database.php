<?php
declare(strict_types=1);

namespace App;

use Illuminate\Database\Capsule\Manager as Capsule;
use PDO;
use RuntimeException;

final class Database
{
    private static ?Capsule $capsule = null;

    public static function boot(): Capsule
    {
        if (self::$capsule !== null) {
            return self::$capsule;
        }

        $capsule = new Capsule();
        $capsule->addConnection([
            'driver' => 'pgsql',
            'host' => self::requiredEnv('DB_HOST'),
            'port' => self::requiredEnv('DB_PORT'),
            'database' => self::requiredEnv('DB_NAME'),
            'username' => self::requiredEnv('DB_USER'),
            'password' => self::requiredEnv('DB_PASSWORD'),
            'charset' => 'utf8',
            'prefix' => '',
        ]);
        $capsule->setAsGlobal();
        $capsule->bootEloquent();

        return self::$capsule = $capsule;
    }

    /** Existing health and monitoring endpoints use the PDO owned by Eloquent. */
    public static function connect(): PDO
    {
        return self::boot()->getConnection()->getPdo();
    }

    private static function requiredEnv(string $name): string
    {
        $value = getenv($name);
        if (!is_string($value) || $value === '') {
            throw new RuntimeException("Missing database setting: {$name}");
        }
        return $value;
    }
}
