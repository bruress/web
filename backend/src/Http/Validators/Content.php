<?php
declare(strict_types=1);

namespace App\Http\Validators;

use App\Http\Validator;

final class Content implements Validator
{
    public function error(mixed $value): ?string
    {
        if ($value === null) {
            return null;
        }
        if (!is_string($value)) {
            return 'Must be text up to 10000 characters';
        }
        $length = preg_match_all('/./us', $value);
        if ($length === false || $length > 10000) {
            return 'Must be text up to 10000 characters';
        }
        return null;
    }
}
