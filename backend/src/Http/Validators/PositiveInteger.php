<?php
declare(strict_types=1);

namespace App\Http\Validators;

use App\Http\Validator;

final class PositiveInteger implements Validator
{
    public function error(mixed $value): ?string
    {
        return is_int($value) && $value > 0 ? null : 'Must be a positive integer';
    }
}
