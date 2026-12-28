<?php
declare(strict_types=1);

if (getenv('APP_ENV') !== 'test') {
    throw new RuntimeException('Tests require APP_ENV=test and an isolated database');
}
require __DIR__ . '/../vendor/autoload.php';
