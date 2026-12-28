<?php
declare(strict_types=1);

namespace Tests\Integration;

use Illuminate\Database\Capsule\Manager as Capsule;
use Tests\Support\ApiTestCase;

final class CardApiTest extends ApiTestCase
{
    public function testCreateEditLabelsDateAndRead(): void
    {
        $user = $this->createUser();
        $boardId = $this->createBoard($user);
        $columnId = $this->createColumn($user, $boardId, 'Todo');
        $base = "/api/boards/{$boardId}/cards";
        $created = $this->request('POST', $base, [
            'title' => 'Task', 'column_id' => $columnId, 'content' => 'Details',
            'labels' => [['text' => 'Ready', 'color' => 'green']], 'due_date' => '2028-02-29',
        ], $user);
        self::assertSame(201, $created->status);
        $cardId = $created->body['card']['id'];
        self::assertSame('Ready', $created->body['card']['labels'][0]['text']);
        $changed = $this->request('PATCH', "{$base}/{$cardId}", ['title' => 'Changed', 'due_date' => null, 'labels' => []], $user);
        self::assertSame(200, $changed->status);
        $read = $this->request('GET', "{$base}/{$cardId}", [], $user);
        self::assertSame('Changed', $read->body['card']['title']);
        self::assertNull($read->body['card']['due_date']);
        self::assertSame([], $read->body['card']['labels']);
    }

    public function testTransferAndDeleteKeepSequentialPositions(): void
    {
        $user = $this->createUser();
        $boardId = $this->createBoard($user);
        $a = $this->createColumn($user, $boardId, 'A');
        $b = $this->createColumn($user, $boardId, 'B');
        $first = $this->createCard($user, $boardId, $a, 'First');
        $second = $this->createCard($user, $boardId, $a, 'Second');
        $third = $this->createCard($user, $boardId, $b, 'Third');
        $base = "/api/boards/{$boardId}/cards";
        self::assertSame(200, $this->request('PATCH', "{$base}/{$first}", ['column_id' => $b], $user)->status);
        $cards = $this->request('GET', $base, [], $user)->body['cards'];
        self::assertSame([$second, $third, $first], array_column($cards, 'id'));
        self::assertSame([1, 1, 2], array_column($cards, 'position'));
        self::assertSame(200, $this->request('DELETE', "{$base}/{$third}", [], $user)->status);
        self::assertSame([1, 1], array_column($this->request('GET', $base, [], $user)->body['cards'], 'position'));
    }

    public function testInvalidColumnAndDateLeaveCardUnchanged(): void
    {
        $user = $this->createUser();
        $boardId = $this->createBoard($user);
        $otherBoard = $this->createBoard($user);
        $columnId = $this->createColumn($user, $boardId, 'A');
        $wrongColumn = $this->createColumn($user, $otherBoard, 'Other');
        $cardId = $this->createCard($user, $boardId, $columnId, 'Original');
        $path = "/api/boards/{$boardId}/cards/{$cardId}";
        self::assertSame(422, $this->request('PATCH', $path, ['title' => 'Changed', 'column_id' => $wrongColumn], $user)->status);
        self::assertSame(422, $this->request('PATCH', $path, ['due_date' => '2027-02-29'], $user)->status);
        self::assertSame(422, $this->request('PATCH', $path, ['labels' => [['text' => 'X', 'color' => 'bad']]], $user)->status);
        self::assertSame('Original', $this->request('GET', $path, [], $user)->body['card']['title']);
        self::assertSame($columnId, Capsule::table('cards')->where('id', $cardId)->value('column_id'));
    }

    public function testOtherUserCannotReadOrChangeCards(): void
    {
        $owner = $this->createUser();
        $stranger = $this->createUser();
        $boardId = $this->createBoard($owner);
        $columnId = $this->createColumn($owner, $boardId, 'A');
        $cardId = $this->createCard($owner, $boardId, $columnId, 'Private');
        $path = "/api/boards/{$boardId}/cards/{$cardId}";
        self::assertSame(403, $this->request('GET', $path, [], $stranger)->status);
        self::assertSame(403, $this->request('DELETE', $path, [], $stranger)->status);
        self::assertSame(401, $this->request('GET', $path)->status);
    }
}
