<?php
declare(strict_types=1);

namespace App\Http;

use App\Models\User;

final class RootController extends Controller
{
    public function handle(array $parameters): array
    {
        return ['service' => 'kanban-api', 'users_count' => User::query()->count()];
    }
}
