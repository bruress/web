<?php
declare(strict_types=1);

namespace App\Http\Validators;

use App\Http\Validator;

final class RequiredString implements Validator
{
    public function error(mixed $value): ?string
    {
        return is_string($value) && $value !== '' ? null : 'Must be a non-empty string';
    }
}
