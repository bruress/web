<?php
declare(strict_types=1);

namespace App\Http\AuthActions;

use App\Http\ActionRequest;
use App\Http\Cookie;
use App\Http\Origin;
use App\Http\Request;
use App\Http\Response;
use App\Session\Auth;

final class LogoutRequest extends ActionRequest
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
        Origin::assertAllowed($this->request);
        $context = $this->auth->requireUser($this->request, true);
        try {
            $context->revoke();
            $context->close();
        } catch (\Throwable $exception) {
            $context->close(false);
            throw $exception;
        }
        return new Response(200, ['message' => 'Logged out'], ['Set-Cookie' => Cookie::clear()]);
    }
}
