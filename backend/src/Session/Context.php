<?php
declare(strict_types=1);

namespace App\Session;

use App\Models\User;

final class Context
{
    public function __construct(
        public readonly User $user,
        public readonly string $token,
        private readonly Lease $lease,
    ) {
    }

    public function csrfToken(): string
    {
        return Csrf::forToken($this->token);
    }

    public function revoke(): void
    {
        $this->lease->revoke();
    }

    public function close(bool $commit = true): void
    {
        $this->lease->close($commit);
    }
}
