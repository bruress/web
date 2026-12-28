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
use App\Http\Validators\Password;
use App\Http\Validators\Text;
use App\Models\User;
use App\Session\Auth;
use App\Session\Csrf;
use App\Session\Store;
use Illuminate\Database\Capsule\Manager as Capsule;
use Illuminate\Database\QueryException;

final class RegisterRequest extends ActionRequest
{
    public function __construct(Request $request, private readonly Store $store, private readonly Auth $auth)
    {
        parent::__construct($request);
    }

    protected function rules(): array
    {
        return ['name' => new Text(), 'email' => new Email(), 'password' => new Password()];
    }

    protected function validateLogic(array $values): void
    {
        Origin::assertAllowed($this->request);
        if (User::query()->where('email', strtolower(trim($values['email'])))->exists()) {
            throw new HttpException(422, ['message' => 'Validation failed', 'errors' => ['email' => 'Already registered']]);
        }
    }

    protected function perform(array $values): Response
    {
        try {
            [$user, $token] = Capsule::connection()->transaction(function () use ($values): array {
                $user = User::query()->create([
                    'name' => trim($values['name']),
                    'email' => strtolower(trim($values['email'])),
                    'password_hash' => password_hash($values['password'], PASSWORD_DEFAULT),
                ]);
                return [$user, $this->store->issue((int) $user->id)];
            });
        } catch (QueryException $exception) {
            if ($exception->getCode() === '23505') {
                throw new HttpException(422, ['message' => 'Validation failed', 'errors' => ['email' => 'Already registered']]);
            }
            throw $exception;
        }
        $this->auth->revokeExisting($this->request);
        return new Response(201, [
            'user' => ['id' => $user->id, 'name' => $user->name, 'email' => $user->email],
            'csrf_token' => Csrf::forToken($token),
        ], ['Set-Cookie' => Cookie::session($token)]);
    }
}
