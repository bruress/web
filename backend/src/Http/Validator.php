<?php
declare(strict_types=1);

namespace App\Http;

interface Validator
{
    public function error(mixed $value): ?string;
}
