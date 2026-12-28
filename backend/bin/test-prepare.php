<?php
declare(strict_types=1);

if (getenv('APP_ENV') !== 'test') {
    throw new RuntimeException('Test database reset requires APP_ENV=test');
}

$source = getenv('DB_NAME');
$user = getenv('DB_USER');
$password = getenv('DB_PASSWORD');
if (!is_string($source) || preg_match('/^[a-z][a-z0-9_]{0,40}$/D', $source) !== 1 ||
    !is_string($user) || $user === '' || !is_string($password) || $password === '') {
    throw new RuntimeException('Valid DB_NAME, DB_USER and DB_PASSWORD are required');
}

$testDatabase = $source . '_test';
$dsn = 'pgsql:host=' . (getenv('DB_HOST') ?: 'postgres') . ';port=' . (getenv('DB_PORT') ?: '5432');
$admin = new PDO($dsn . ';dbname=postgres', $user, $password, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
$check = $admin->prepare('SELECT 1 FROM pg_database WHERE datname = ?');
$check->execute([$testDatabase]);
if (!$check->fetchColumn()) {
    $admin->exec('CREATE DATABASE "' . $testDatabase . '"');
}
$admin = null;

$test = new PDO($dsn . ';dbname=' . $testDatabase, $user, $password, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
$test->exec('DROP SCHEMA public CASCADE');
$test->exec('CREATE SCHEMA public');
fwrite(STDOUT, "Reset isolated database {$testDatabase}\n");
