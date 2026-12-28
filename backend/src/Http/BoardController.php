<?php
declare(strict_types=1);

namespace App\Http;

use App\Models\Board;
use App\Models\BoardColumn;
use App\Models\Card;
use App\Session\Context;

final class BoardController extends AuthorizedController
{
    public function list(Request $request): Response
    {
        return $this->withUser($request, false, static function (Context $context): Response {
            $boards = Board::query()->where('owner_id', $context->user->id)->orderBy('id')->get();
            return new Response(200, ['boards' => $boards->map(self::format(...))->all()]);
        });
    }

    public function create(Request $request): Response
    {
        return $this->withUser($request, true, function (Context $context) use ($request): Response {
            $board = Board::query()->create(['owner_id' => $context->user->id, 'name' => $this->title($request)]);
            return new Response(201, ['board' => self::format($board)]);
        });
    }

    public function show(Request $request): Response
    {
        return $this->withUser($request, false, function (Context $context) use ($request): Response {
            return new Response(200, ['board' => self::format($this->board($context, $this->id($request, 'boardId')))]);
        });
    }

    public function update(Request $request): Response
    {
        return $this->withUser($request, true, function (Context $context) use ($request): Response {
            $board = $this->board($context, $this->id($request, 'boardId'), true);
            $board->name = $this->title($request);
            $board->save();
            return new Response(200, ['board' => self::format($board)]);
        });
    }

    public function delete(Request $request): Response
    {
        return $this->withUser($request, true, function (Context $context) use ($request): Response {
            $board = $this->board($context, $this->id($request, 'boardId'), true);
            Card::query()->where('board_id', $board->id)->delete();
            BoardColumn::query()->where('board_id', $board->id)->delete();
            $board->delete();
            return new Response(200, ['deleted' => true]);
        });
    }

    public static function format(Board $board): array
    {
        return ['id' => (int) $board->id, 'title' => $board->name];
    }
}
