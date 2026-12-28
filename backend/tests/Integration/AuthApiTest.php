<?php
declare(strict_types=1);

namespace Tests\Integration;

use Illuminate\Database\Capsule\Manager as Capsule;
use Tests\Support\ApiTestCase;

final class AuthApiTest extends ApiTestCase
{
    public function testRegisterMeLogoutAndLogin(): void
    {
        $user = $this->createUser();
        $me = $this->request('GET', '/api/users/me', [], $user);
        self::assertSame(200, $me->status);
        self::assertSame($user['email'], $me->body['user']['email']);
        self::assertArrayNotHasKey('password_hash', $me->body['user']);
        $logout = $this->request('POST', '/api/auth/logout', [], $user);
        self::assertSame(200, $logout->status);
        self::assertSame(401, $this->request('GET', '/api/users/me', [], $user)->status);
        $login = $this->request('POST', '/api/auth/login', ['email' => $user['email'], 'password' => $user['password']]);
        self::assertSame(200, $login->status);
        self::assertNotSame($user['token'], explode('=', explode(';', $login->headers['Set-Cookie'])[0])[1]);
    }

    public function testInvalidRegistrationAndDuplicateEmail(): void
    {
        $bad = $this->request('POST', '/api/auth/register', ['name' => '', 'email' => 'bad', 'password' => 'short']);
        self::assertSame(422, $bad->status);
        self::assertArrayHasKey('email', $bad->body['errors']);
        $user = $this->createUser();
        $duplicate = $this->request('POST', '/api/auth/register', ['name' => 'Other', 'email' => $user['email'], 'password' => $user['password']]);
        self::assertSame(422, $duplicate->status);
        self::assertArrayHasKey('email', $duplicate->body['errors']);
        self::assertNotSame($user['password'], Capsule::table('users')->where('id', $user['id'])->value('password_hash'));
    }

    public function testNoSessionBadPasswordAndCsrf(): void
    {
        $user = $this->createUser();
        self::assertSame(401, $this->request('GET', '/api/boards')->status);
        self::assertSame(401, $this->request('POST', '/api/auth/login', ['email' => $user['email'], 'password' => 'wrong'])->status);
        self::assertSame(403, $this->request('POST', '/api/boards', ['title' => 'Denied'], $user, false)->status);
    }
}
