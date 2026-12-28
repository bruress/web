<?php
declare(strict_types=1);

namespace App\Http\Validators;

use App\Http\Validator;

final class Direction implements Validator
{
    public function error(mixed $value): ?string
    {
        return in_array($value, ['left', 'right'], true) ? null : 'Must be left or right';
    }
}
