<?php
declare(strict_types=1);

namespace App\Http;

abstract class Controller
{
    final protected function execute(ActionRequest $request): Response
    {
        return $request->run();
    }
}
