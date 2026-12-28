<?php
declare(strict_types=1);

namespace App\Http\AuthActions;

use App\Http\ActionRequest;
use App\Http\Cookie;
use App\Http\Request;
use App\Http\Response;
use App\Session\Auth;

final class CurrentUserRequest extends ActionRequest
{
    public function __construct(Request $request, private readonly Auth $auth)
    {
        parent::__construct($request);
    }

    protected function rules(): array
    {
        return [];
    }

    protected function perform(array $values): Response
    {
        $context = $this->auth->requireUser($this->request);
        try {
            $body = [
                'user' => ['id' => $context->user->id, 'name' => $context->user->name, 'email' => $context->user->email],
                'csrf_token' => $context->csrfToken(),
            ];
            $context->close();
            return new Response(200, $body, ['Set-Cookie' => Cookie::session($context->token)]);
        } catch (\Throwable $exception) {
            $context->close(false);
            throw $exception;
        }
    }
}
