<?php
declare(strict_types=1);

namespace App\Http;

use App\Http\Validators\PositiveId;
use App\Http\Validators\Text;
use App\Models\Board;
use App\Session\Auth;
use App\Session\Context;
use Throwable;

abstract class AuthorizedController extends Controller
{
    public function __construct(protected readonly Auth $auth)
    {
    }

    /** @param callable(Context): Response $operation */
    protected function withUser(Request $request, bool $write, callable $operation): Response
    {
        if ($write) {
            Origin::assertAllowed($request);
        }
        $context = $this->auth->requireUser($request, $write);
        try {
            $response = $operation($context);
            $context->close();
            return $response;
        } catch (Throwable $exception) {
            $context->close(false);
            throw $exception;
        }
    }

    protected function id(Request $request, string $name): int
    {
        $value = $request->parameters[$name] ?? null;
        $error = (new PositiveId())->error($value);
        if ($error !== null) {
            throw new HttpException(422, ['message' => 'Validation failed', 'errors' => [$name => $error]]);
        }
        return (int) $value;
    }

    protected function title(Request $request): string
    {
        $value = $request->body['title'] ?? null;
        $error = (new Text())->error($value);
        if ($error !== null) {
            throw new HttpException(422, ['message' => 'Validation failed', 'errors' => ['title' => $error]]);
        }
        return trim($value);
    }

    protected function board(Context $context, int $boardId, bool $lock = false): Board
    {
        $query = Board::query()->whereKey($boardId);
        $board = ($lock ? $query->lockForUpdate() : $query)->first();
        if ($board === null) {
            throw new HttpException(404, ['message' => 'Board not found']);
        }
        if ((int) $board->owner_id !== (int) $context->user->id) {
            throw new HttpException(403, ['message' => 'Board access denied']);
        }
        return $board;
    }
}
