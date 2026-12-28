<?php
declare(strict_types=1);

namespace App\Http\Validators;

use App\Http\Validator;

final class PositiveId implements Validator
{
    public function error(mixed $value): ?string
    {
        return is_string($value) && ctype_digit($value) && (int) $value > 0
            ? null
            : 'Must be a positive integer';
    }
}
