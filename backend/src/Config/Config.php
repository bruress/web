<?php
declare(strict_types=1);

namespace App\Config;

use RuntimeException;

final class Config
{
    private static ?self $instance = null;
    private array $values;

    private function __construct()
    {
        $environment = getenv('APP_ENV');
        if (!is_string($environment) || $environment === '') {
            throw new RuntimeException('APP_ENV is required');
        }
        $base = require __DIR__ . '/../../config/config.php';
        $localFile = __DIR__ . '/../../config/local.php';
        $local = is_file($localFile) ? require $localFile : [];
        if (!isset($base[$environment]) || !is_array($base[$environment])) {
            throw new RuntimeException("Unknown APP_ENV: {$environment}");
        }
        $override = $local[$environment] ?? [];
        if (!is_array($override)) {
            throw new RuntimeException("Invalid local configuration for {$environment}");
        }
        $this->values = array_replace_recursive($base[$environment], $override);
    }

    public static function boot(): self
    {
        return self::$instance ??= new self();
    }

    public function requireString(string $path): string
    {
        $value = $this->value($path);
        if (!is_string($value) || $value === '') {
            throw new RuntimeException("Missing configuration value: {$path}");
        }
        if (str_starts_with($value, 'enc:')) {
            return Encoder::fromEnvironment()->decrypt($value);
        }
        return $value;
    }

    public function requireSecret(string $path): string
    {
        $value = $this->value($path);
        if (!is_string($value) || !str_starts_with($value, 'enc:')) {
            throw new RuntimeException("Missing encrypted configuration value: {$path}");
        }
        return Encoder::fromEnvironment()->decrypt($value);
    }

    private function value(string $path): mixed
    {
        $value = $this->values;
        foreach (explode('.', $path) as $part) {
            if (!is_array($value) || !array_key_exists($part, $value)) {
                throw new RuntimeException("Missing configuration value: {$path}");
            }
            $value = $value[$part];
        }
        return $value;
    }
}
