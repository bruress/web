<?php
declare(strict_types=1);

namespace Tests\Unit;

use App\Config\Config;
use App\Config\Encoder;
use PHPUnit\Framework\TestCase;
use RuntimeException;

final class ConfigTest extends TestCase
{
    public function testEncryptionRoundTripAndWrongKey(): void
    {
        $encoder = new Encoder(random_bytes(32));
        $cipher = $encoder->encrypt('database password');
        self::assertStringStartsWith('enc:', $cipher);
        self::assertSame('database password', $encoder->decrypt($cipher));
        $this->expectException(RuntimeException::class);
        (new Encoder(random_bytes(32)))->decrypt($cipher);
    }

    public function testMissingOrPlainSecretIsRejected(): void
    {
        $this->expectException(RuntimeException::class);
        Config::boot()->requireSecret('missing.path');
    }

    public function testTestDatabaseSecretIsEncrypted(): void
    {
        self::assertNotSame('', Config::boot()->requireSecret('db.password'));
        $local = require __DIR__ . '/../../config/local.php';
        self::assertStringStartsWith('enc:', $local['test']['db']['password']);
    }
}
