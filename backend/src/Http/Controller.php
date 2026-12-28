<?php
declare(strict_types=1);

namespace App\Http;

abstract class Controller
{
    /** @param array<string, string> $parameters */
    abstract public function handle(array $parameters): array;
}
