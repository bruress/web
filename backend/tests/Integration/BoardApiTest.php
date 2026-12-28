<?php
declare(strict_types=1);

namespace Tests\Integration;

use Illuminate\Database\Capsule\Manager as Capsule;
use Tests\Support\ApiTestCase;

final class BoardApiTest extends ApiTestCase
{
    public function testCreateListRenameAndDelete(): void
    {
        $user = $this->createUser();
        $boardId = $this->createBoard($user);
        $path = "/api/boards/{$boardId}";
        self::assertSame(200, $this->request('GET', $path, [], $user)->status);
        self::assertCount(1, $this->request('GET', '/api/boards', [], $user)->body['boards']);
        self::assertSame('Renamed', $this->request('PATCH', $path, ['title' => 'Renamed'], $user)->body['board']['title']);
        self::assertSame(200, $this->request('DELETE', $path, [], $user)->status);
        self::assertSame(404, $this->request('GET', $path, [], $user)->status);
    }

    public function testOwnershipAndInvalidTitle(): void
    {
        $owner = $this->createUser();
        $stranger = $this->createUser();
        $boardId = $this->createBoard($owner);
        self::assertSame([], $this->request('GET', '/api/boards', [], $stranger)->body['boards']);
        self::assertSame(403, $this->request('PATCH', "/api/boards/{$boardId}", ['title' => 'Stolen'], $stranger)->status);
        $invalid = $this->request('POST', '/api/boards', ['title' => '  '], $owner);
        self::assertSame(422, $invalid->status);
        self::assertArrayHasKey('title', $invalid->body['errors']);
    }

    public function testDeleteRemovesColumnsAndCards(): void
    {
        $user = $this->createUser();
        $boardId = $this->createBoard($user);
        $columnId = $this->createColumn($user, $boardId, 'Todo');
        $cardId = $this->createCard($user, $boardId, $columnId, 'Task');
        self::assertSame(200, $this->request('DELETE', "/api/boards/{$boardId}", [], $user)->status);
        self::assertFalse(Capsule::table('columns')->where('id', $columnId)->exists());
        self::assertFalse(Capsule::table('cards')->where('id', $cardId)->exists());
    }
}
