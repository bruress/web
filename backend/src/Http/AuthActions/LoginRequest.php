<?php
declare(strict_types=1);

namespace App\Http\AuthActions;

use App\Http\ActionRequest;
use App\Http\Cookie;
use App\Http\HttpException;
use App\Http\Origin;
use App\Http\Request;
use App\Http\Response;
use App\Http\Validators\Email;
use App\Http\Validators\RequiredString;
use App\Models\User;
use App\Metrics;
use App\Session\Auth;
use App\Session\Csrf;
use App\Session\Store;

final class LoginRequest extends ActionRequest
{
    public function __construct(Request $request, private readonly Store $store, private readonly Auth $auth)
    {
        parent::__construct($request);
    }

    protected function rules(): array
    {
        return ['email' => new Email(), 'password' => new RequiredString()];
    }

    protected function validateLogic(array $values): void
    {
        Origin::assertAllowed($this->request);
    }

    protected function perform(array $values): Response
    {
        $user = User::query()->where('email', strtolower(trim($values['email'])))->first();
        if ($user === null || !password_verify($values['password'], $user->password_hash)) {
            Metrics::invalidLogin();
            throw new HttpException(401, ['message' => 'Invalid email or password']);
        }
        $token = $this->store->issue((int) $user->id);
        $this->auth->revokeExisting($this->request);
        return new Response(200, [
            'user' => ['id' => $user->id, 'name' => $user->name, 'email' => $user->email],
            'csrf_token' => Csrf::forToken($token),
        ], ['Set-Cookie' => Cookie::session($token)]);
    }
}
