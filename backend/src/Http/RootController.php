<?php
declare(strict_types=1);

namespace App\Http;

use App\Models\User;

final class RootController extends Controller
{
    public function index(Request $request): Response
    {
        return new Response(200, ['service' => 'kanban-api', 'users_count' => User::query()->count()]);
    }
}
