<?php
declare(strict_types=1);

namespace App\Config;

use RuntimeException;

final class Encoder
{
    private const PREFIX = 'enc:';

    public function __construct(private readonly string $key)
    {
        if (strlen($key) !== 32) {
            throw new RuntimeException('APP_KEY must contain 32 bytes');
        }
    }

    public static function fromEnvironment(): self
    {
        $hex = getenv('APP_KEY');
        if (!is_string($hex) || preg_match('/^[a-f0-9]{64}$/iD', $hex) !== 1) {
            throw new RuntimeException('APP_KEY must contain 64 hexadecimal characters');
        }
        return new self(hex2bin($hex));
    }

    public function encrypt(string $value): string
    {
        $iv = random_bytes(12);
        $tag = '';
        $ciphertext = openssl_encrypt($value, 'aes-256-gcm', $this->key, OPENSSL_RAW_DATA, $iv, $tag);
        if ($ciphertext === false) {
            throw new RuntimeException('Unable to encrypt configuration value');
        }
        return self::PREFIX . base64_encode($iv . $tag . $ciphertext);
    }

    public function decrypt(string $value): string
    {
        if (!str_starts_with($value, self::PREFIX)) {
            throw new RuntimeException('Expected an encrypted configuration value');
        }
        $payload = base64_decode(substr($value, strlen(self::PREFIX)), true);
        if ($payload === false || strlen($payload) < 28) {
            throw new RuntimeException('Invalid encrypted configuration value');
        }
        $plain = openssl_decrypt(substr($payload, 28), 'aes-256-gcm', $this->key, OPENSSL_RAW_DATA, substr($payload, 0, 12), substr($payload, 12, 16));
        if ($plain === false) {
            throw new RuntimeException('Unable to decrypt configuration value');
        }
        return $plain;
    }
}
