<?php
declare(strict_types=1);

namespace Tests\Integration;

use App\Config\Config;
use App\Session\Csrf;
use App\Session\Store;
use Illuminate\Database\Capsule\Manager as Capsule;
use PDO;
use Tests\Support\ApiTestCase;

final class ColumnApiTest extends ApiTestCase
{
    public function testCreateRenameMoveBothWaysAndBoundary(): void
    {
        $user = $this->createUser();
        $boardId = $this->createBoard($user);
        $a = $this->createColumn($user, $boardId, 'A');
        $b = $this->createColumn($user, $boardId, 'B');
        $c = $this->createColumn($user, $boardId, 'C');
        $base = "/api/boards/{$boardId}/columns";
        self::assertSame('Second', $this->request('PATCH', "{$base}/{$b}", ['title' => 'Second'], $user)->body['column']['title']);
        $right = $this->request('POST', "{$base}/{$a}/move", ['direction' => 'right'], $user);
        self::assertSame([$b, $a, $c], array_column($right->body['columns'], 'id'));
        $left = $this->request('POST', "{$base}/{$a}/move", ['direction' => 'left'], $user);
        self::assertSame([$a, $b, $c], array_column($left->body['columns'], 'id'));
        $boundary = $this->request('POST', "{$base}/{$a}/move", ['direction' => 'left'], $user);
        self::assertSame([$a, $b, $c], array_column($boundary->body['columns'], 'id'));
        self::assertSame([1, 2, 3], array_column($this->request('GET', $base, [], $user)->body['columns'], 'position'));
    }

    public function testInvalidMoveCannotChangeOrderOrOtherBoard(): void
    {
        $user = $this->createUser();
        $other = $this->createUser();
        $boardId = $this->createBoard($user);
        $columnId = $this->createColumn($user, $boardId, 'A');
        $path = "/api/boards/{$boardId}/columns/{$columnId}/move";
        self::assertSame(422, $this->request('POST', $path, ['direction' => 'up'], $user)->status);
        self::assertSame(403, $this->request('POST', $path, ['direction' => 'right'], $other)->status);
        self::assertSame(1, Capsule::table('columns')->where('id', $columnId)->value('position'));
    }

    public function testDeleteRemovesCardsAndNormalizesPositions(): void
    {
        $user = $this->createUser();
        $boardId = $this->createBoard($user);
        $a = $this->createColumn($user, $boardId, 'A');
        $b = $this->createColumn($user, $boardId, 'B');
        $c = $this->createColumn($user, $boardId, 'C');
        $card = $this->createCard($user, $boardId, $b, 'Task');
        self::assertSame(200, $this->request('DELETE', "/api/boards/{$boardId}/columns/{$b}", [], $user)->status);
        self::assertFalse(Capsule::table('cards')->where('id', $card)->exists());
        self::assertSame([$a, $c], Capsule::table('columns')->where('board_id', $boardId)->orderBy('position')->pluck('id')->all());
        self::assertSame([1, 2], Capsule::table('columns')->where('board_id', $boardId)->orderBy('position')->pluck('position')->all());
    }

    public function testConcurrentMovesSerializeWithoutDuplicatePositions(): void
    {
        $user = $this->createUser();
        $boardId = $this->createBoard($user);
        $a = $this->createColumn($user, $boardId, 'A');
        $b = $this->createColumn($user, $boardId, 'B');
        $c = $this->createColumn($user, $boardId, 'C');
        $d = $this->createColumn($user, $boardId, 'D');
        $config = Config::boot();
        $pdo = new PDO('pgsql:host=' . $config->requireString('db.host') . ';port=' . $config->requireString('db.port') . ';dbname=' . $config->requireString('db.database'),
            $config->requireString('db.username'), $config->requireSecret('db.password'), [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
        $pdo->beginTransaction();
        $pdo->prepare('SELECT id FROM boards WHERE id = ? FOR UPDATE')->execute([$boardId]);
        $processes = [];
        foreach ([1, 2] as $_) {
            $token = (new Store())->issue($user['id']);
            $pipes = [];
            $process = proc_open(['php', __DIR__ . '/../Support/concurrent-move.php'], [0 => ['pipe', 'r'], 1 => ['pipe', 'w'], 2 => ['pipe', 'w']], $pipes);
            self::assertIsResource($process);
            fwrite($pipes[0], json_encode(['path' => "/api/boards/{$boardId}/columns/{$b}/move", 'token' => $token, 'csrf' => Csrf::forToken($token)], JSON_THROW_ON_ERROR));
            fclose($pipes[0]);
            $processes[] = [$process, $pipes];
        }
        usleep(100000);
        $pdo->commit();
        foreach ($processes as [$process, $pipes]) {
            $output = stream_get_contents($pipes[1]);
            $error = stream_get_contents($pipes[2]);
            fclose($pipes[1]);
            fclose($pipes[2]);
            self::assertSame(0, proc_close($process), $error);
            self::assertSame(200, json_decode($output, true, 512, JSON_THROW_ON_ERROR)['status']);
        }
        $ordered = $this->request('GET', "/api/boards/{$boardId}/columns", [], $user)->body['columns'];
        self::assertSame([$a, $c, $d, $b], array_column($ordered, 'id'));
        self::assertSame([1, 2, 3, 4], array_column($ordered, 'position'));
    }
}
