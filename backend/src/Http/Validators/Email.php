<?php
declare(strict_types=1);

namespace App\Http\Validators;

use App\Http\Validator;

final class Email implements Validator
{
    public function error(mixed $value): ?string
    {
        if (!is_string($value) || strlen($value) > 255 || filter_var($value, FILTER_VALIDATE_EMAIL) === false) {
            return 'Must be a valid email address up to 255 characters';
        }
        return null;
    }
}
