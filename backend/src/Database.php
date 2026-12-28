<?php
declare(strict_types=1);

namespace App;

use App\Config\Config;
use Illuminate\Database\Capsule\Manager as Capsule;
use PDO;

final class Database
{
    private static ?Capsule $capsule = null;

    public static function boot(): Capsule
    {
        if (self::$capsule !== null) {
            return self::$capsule;
        }

        $config = Config::boot();
        $capsule = new Capsule();
        $capsule->addConnection([
            'driver' => 'pgsql',
            'host' => $config->requireString('db.host'),
            'port' => $config->requireString('db.port'),
            'database' => $config->requireString('db.database'),
            'username' => $config->requireString('db.username'),
            'password' => $config->requireSecret('db.password'),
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

}
