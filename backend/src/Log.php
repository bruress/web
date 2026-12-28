<?php
declare(strict_types=1);

namespace App;

use Monolog\Formatter\JsonFormatter;
use Monolog\Handler\StreamHandler;
use Monolog\Logger;

final class Log
{
    private static ?Logger $logger = null;

    public static function requestId(): string
    {
        return (string) ($_SERVER['HTTP_X_REQUEST_ID'] ?? '');
    }

    public static function info(string $message, array $context = []): void
    {
        self::logger()->info($message, self::context($context));
    }

    public static function error(string $message, array $context = []): void
    {
        self::logger()->error($message, self::context($context));
    }

    private static function logger(): Logger
    {
        if (self::$logger !== null) {
            return self::$logger;
        }
        $handler = new StreamHandler('php://stderr');
        $handler->setFormatter(new JsonFormatter());
        $logger = new Logger('trello');
        $logger->pushHandler($handler);
        return self::$logger = $logger;
    }

    private static function context(array $context): array
    {
        return ['request_id' => self::requestId()] + $context;
    }
}
