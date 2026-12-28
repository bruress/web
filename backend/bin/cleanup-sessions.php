<?php
declare(strict_types=1);

use App\Log;
use App\Session\Store;

require __DIR__ . '/../vendor/autoload.php';

try {
    $count = (new Store())->cleanup();
    Log::info('session cleanup completed', ['deleted' => $count]);
    fwrite(STDOUT, "Removed {$count} expired sessions\n");
} catch (Throwable $exception) {
    Log::error('session cleanup failed', ['exception' => $exception::class, 'message' => $exception->getMessage()]);
    fwrite(STDERR, "Session cleanup failed\n");
    exit(1);
}
