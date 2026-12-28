<?php
declare(strict_types=1);

namespace App\Session;

use Illuminate\Database\Connection;

/** Holds the row lock until the request has finished. */
final class Lease
{
    private bool $closed = false;

    public function __construct(
        private readonly Connection $connection,
        public readonly int $userId,
        private readonly string $tokenHash,
    ) {
    }

    public function revoke(): void
    {
        $this->connection->table('sessions')->where('token_hash', $this->tokenHash)->delete();
    }

    public function close(bool $commit = true): void
    {
        if ($this->closed) {
            return;
        }
        $commit ? $this->connection->commit() : $this->connection->rollBack();
        $this->closed = true;
    }

    public function __destruct()
    {
        if (!$this->closed) {
            $this->connection->rollBack();
        }
    }
}
