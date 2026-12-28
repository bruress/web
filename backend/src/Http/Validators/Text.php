<?php
declare(strict_types=1);

namespace App\Http\Validators;

use App\Http\Validator;

final class Text implements Validator
{
    public function __construct(private readonly int $minLength = 1, private readonly int $maxLength = 255)
    {
    }

    public function error(mixed $value): ?string
    {
        if (!is_string($value)) {
            return 'Must be a string';
        }
        $length = preg_match_all('/./us', trim($value));
        if ($length === false || $length < $this->minLength || $length > $this->maxLength) {
            return "Must contain {$this->minLength}–{$this->maxLength} characters";
        }
        return null;
    }
}
