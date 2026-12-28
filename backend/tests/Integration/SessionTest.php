<?php
declare(strict_types=1);

namespace Tests\Integration;

use App\Config\Config;
use App\Session\Store;
use Illuminate\Database\Capsule\Manager as Capsule;
use PDO;
use PDOException;
use Tests\Support\ApiTestCase;

final class SessionTest extends ApiTestCase
{
    public function testIssueLocksRowAndRevokeMakesTokenUnusable(): void
    {
        $user = $this->createUser();
        $store = new Store();
        $token = $store->issue($user['id']);
        $hash = hash('sha256', $token);
        self::assertTrue(Capsule::table('sessions')->where('token_hash', $hash)->exists());
        $lease = $store->open($token);
        self::assertNotNull($lease);
        $config = Config::boot();
        $pdo = new PDO('pgsql:host=' . $config->requireString('db.host') . ';port=' . $config->requireString('db.port') . ';dbname=' . $config->requireString('db.database'),
            $config->requireString('db.username'), $config->requireSecret('db.password'), [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
        $pdo->beginTransaction();
        try {
            $statement = $pdo->prepare('SELECT token_hash FROM sessions WHERE token_hash = ? FOR UPDATE NOWAIT');
            $statement->execute([$hash]);
            self::fail('Session row should be locked');
        } catch (PDOException $exception) {
            self::assertSame('55P03', $exception->getCode());
        } finally {
            $pdo->rollBack();
        }
        $lease->revoke();
        $lease->close();
        self::assertNull($store->open($token));
    }

    public function testExpiredSessionsAreRemovedByCronCommand(): void
    {
        $user = $this->createUser();
        $token = (new Store())->issue($user['id']);
        Capsule::table('sessions')->where('token_hash', hash('sha256', $token))->update(['expires_at' => '2000-01-01 00:00:00']);
        $command = 'php ' . escapeshellarg(__DIR__ . '/../../bin/cleanup-sessions.php');
        exec($command, $output, $status);
        self::assertSame(0, $status);
        self::assertContains('Removed 1 expired sessions', $output);
        self::assertNull((new Store())->open($token));
    }
}
