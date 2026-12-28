<?php
declare(strict_types=1);

namespace App\Http\Validators;

use App\Http\Validator;
use DateTimeImmutable;

final class DueDate implements Validator
{
    public function error(mixed $value): ?string
    {
        if ($value === null) {
            return null;
        }
        if (!is_string($value) || preg_match('/^\d{4}-\d{2}-\d{2}$/D', $value) !== 1) {
            return 'Must be a date in YYYY-MM-DD format';
        }
        $date = DateTimeImmutable::createFromFormat('!Y-m-d', $value);
        return $date !== false && $date->format('Y-m-d') === $value
            ? null
            : 'Must be a valid calendar date';
    }
}
