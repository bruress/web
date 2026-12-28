<?php
declare(strict_types=1);

use App\Database;
use App\Http\ApiRouter;
use App\Http\HttpException;
use App\Http\Request;
use App\Session\Store;

require __DIR__ . '/../../vendor/autoload.php';
if (getenv('APP_ENV') !== 'test') {
    exit(2);
}
$input = json_decode(stream_get_contents(STDIN), true, 512, JSON_THROW_ON_ERROR);
Database::boot();
try {
    $response = ApiRouter::create()->dispatch(new Request(
        'POST', $input['path'], ['direction' => 'right'], [],
        [Store::COOKIE_NAME => $input['token']], ['x-csrf-token' => $input['csrf']],
    ));
    fwrite(STDOUT, json_encode(['status' => $response->status], JSON_THROW_ON_ERROR));
} catch (HttpException $exception) {
    fwrite(STDOUT, json_encode(['status' => $exception->status], JSON_THROW_ON_ERROR));
}
