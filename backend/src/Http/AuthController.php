<?php
declare(strict_types=1);

namespace App\Http;

use App\Http\AuthActions\CurrentUserRequest;
use App\Http\AuthActions\LoginRequest;
use App\Http\AuthActions\LogoutRequest;
use App\Http\AuthActions\RegisterRequest;
use App\Session\Auth;
use App\Session\Store;

final class AuthController extends Controller
{
    private readonly Auth $auth;

    public function __construct(private readonly Store $store)
    {
        $this->auth = new Auth($store);
    }

    public function register(Request $request): Response
    {
        return $this->execute(new RegisterRequest($request, $this->store, $this->auth));
    }

    public function login(Request $request): Response
    {
        return $this->execute(new LoginRequest($request, $this->store, $this->auth));
    }

    public function logout(Request $request): Response
    {
        return $this->execute(new LogoutRequest($request, $this->auth));
    }

    public function me(Request $request): Response
    {
        return $this->execute(new CurrentUserRequest($request, $this->auth));
    }
}
