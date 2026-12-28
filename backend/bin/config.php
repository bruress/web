<?php
declare(strict_types=1);

use App\Config\Encoder;

require __DIR__ . '/../vendor/autoload.php';

$command = $argv[1] ?? '';
$encoder = Encoder::fromEnvironment();
if ($command === 'encrypt' || $command === 'decrypt') {
    $input = rtrim(stream_get_contents(STDIN), "\r\n");
    fwrite(STDOUT, ($command === 'encrypt' ? $encoder->encrypt($input) : $encoder->decrypt($input)) . "\n");
    exit(0);
}

if ($command !== 'init-db') {
    fwrite(STDERR, "Usage: php bin/config.php encrypt|decrypt|init-db\n");
    exit(2);
}

$required = [];
foreach (['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'] as $name) {
    $value = getenv($name);
    if (!is_string($value) || $value === '') {
        throw new RuntimeException("Missing {$name}");
    }
    $required[$name] = $value;
}

$environment = getenv('APP_ENV');
if (!is_string($environment) || $environment === '') {
    throw new RuntimeException('APP_ENV is required');
}
$path = __DIR__ . '/../config/local.php';
$existing = is_file($path) ? require $path : [];
$existing[$environment]['db'] = [
    'host' => $required['DB_HOST'],
    'port' => $required['DB_PORT'],
    'database' => $required['DB_NAME'],
    'username' => $required['DB_USER'],
    'password' => $encoder->encrypt($required['DB_PASSWORD']),
];
$content = "<?php\ndeclare(strict_types=1);\nreturn " . var_export($existing, true) . ";\n";
if (file_put_contents($path, $content, LOCK_EX) === false) {
    throw new RuntimeException('Unable to write local configuration');
}
chmod($path, 0600);
fwrite(STDOUT, "Encrypted local database configuration written for {$environment}\n");
