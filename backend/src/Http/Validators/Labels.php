<?php
declare(strict_types=1);

namespace App\Http\Validators;

use App\Http\Validator;

final class Labels implements Validator
{
    public const COLORS = ['green', 'yellow', 'orange', 'red', 'purple', 'blue', 'cyan', 'pink'];

    public function error(mixed $value): ?string
    {
        if (!is_array($value) || !array_is_list($value) || count($value) > 5) {
            return 'Must be a list of up to 5 labels';
        }
        foreach ($value as $label) {
            if (!is_array($label) || !isset($label['text'], $label['color']) ||
                (new Text(1, 40))->error($label['text']) !== null ||
                !in_array($label['color'], self::COLORS, true)) {
                return 'Each label needs text (1–40 characters) and a supported color';
            }
        }
        return null;
    }
}
