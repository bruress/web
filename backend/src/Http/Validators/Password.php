<?php
declare(strict_types=1);

namespace App\Http\Validators;

use App\Http\Validator;

final class Password implements Validator
{
    public function error(mixed $value): ?string
    {
        if (!is_string($value) || preg_match_all('/./us', $value) < 8) {
            return 'Must contain at least 8 characters';
        }
        return null;
    }
}
