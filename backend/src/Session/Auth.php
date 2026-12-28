<?php
declare(strict_types=1);

namespace App\Session;

use App\Http\HttpException;
use App\Http\Request;
use App\Models\User;
use Throwable;

final class Auth
{
    public function __construct(private readonly Store $store)
    {
    }

    public function requireUser(Request $request, bool $requireCsrf = false): Context
    {
        $token = $request->cookie(Store::COOKIE_NAME);
        $lease = $token === null ? null : $this->store->open($token);
        if ($lease === null) {
            throw new HttpException(401, ['message' => 'Authentication required']);
        }
        try {
            $user = User::query()->find($lease->userId);
            if ($user === null) {
                $lease->revoke();
                $lease->close();
                throw new HttpException(401, ['message' => 'Authentication required']);
            }
            if ($requireCsrf) {
                $provided = $request->header('x-csrf-token') ?? '';
                if (!hash_equals(Csrf::forToken($token), $provided)) {
                    throw new HttpException(403, ['message' => 'Invalid CSRF token']);
                }
            }
            return new Context($user, $token, $lease);
        } catch (Throwable $exception) {
            $lease->close(false);
            throw $exception;
        }
    }

    public function revokeExisting(Request $request): void
    {
        $token = $request->cookie(Store::COOKIE_NAME);
        $lease = $token === null ? null : $this->store->open($token);
        if ($lease !== null) {
            $lease->revoke();
            $lease->close();
        }
    }
}
