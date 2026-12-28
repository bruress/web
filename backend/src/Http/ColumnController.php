<?php
declare(strict_types=1);

namespace App\Http;

use App\Http\Validators\Direction;
use App\Models\Board;
use App\Models\BoardColumn;
use App\Models\Card;
use App\Session\Context;

final class ColumnController extends AuthorizedController
{
    public function list(Request $request): Response
    {
        return $this->withUser($request, false, function (Context $context) use ($request): Response {
            $board = $this->board($context, $this->id($request, 'boardId'));
            return new Response(200, ['columns' => $this->all($board)]);
        });
    }

    public function create(Request $request): Response
    {
        return $this->withUser($request, true, function (Context $context) use ($request): Response {
            $board = $this->board($context, $this->id($request, 'boardId'), true);
            $column = BoardColumn::query()->create([
                'board_id' => $board->id,
                'name' => $this->title($request),
                'position' => (int) BoardColumn::query()->where('board_id', $board->id)->max('position') + 1,
            ]);
            return new Response(201, ['column' => self::format($column)]);
        });
    }

    public function show(Request $request): Response
    {
        return $this->withUser($request, false, function (Context $context) use ($request): Response {
            $board = $this->board($context, $this->id($request, 'boardId'));
            return new Response(200, ['column' => self::format($this->column($board, $this->id($request, 'columnId')))]);
        });
    }

    public function update(Request $request): Response
    {
        return $this->withUser($request, true, function (Context $context) use ($request): Response {
            $board = $this->board($context, $this->id($request, 'boardId'), true);
            $column = $this->column($board, $this->id($request, 'columnId'));
            $column->name = $this->title($request);
            $column->save();
            return new Response(200, ['column' => self::format($column)]);
        });
    }

    public function delete(Request $request): Response
    {
        return $this->withUser($request, true, function (Context $context) use ($request): Response {
            $board = $this->board($context, $this->id($request, 'boardId'), true);
            $column = $this->column($board, $this->id($request, 'columnId'));
            Card::query()->where('column_id', $column->id)->delete();
            $column->delete();
            foreach (BoardColumn::query()->where('board_id', $board->id)->orderBy('position')->get()->values() as $index => $remaining) {
                if ((int) $remaining->position !== $index + 1) {
                    $remaining->position = $index + 1;
                    $remaining->save();
                }
            }
            return new Response(200, ['deleted' => true]);
        });
    }

    public function move(Request $request): Response
    {
        return $this->withUser($request, true, function (Context $context) use ($request): Response {
            $direction = $request->body['direction'] ?? null;
            $error = (new Direction())->error($direction);
            if ($error !== null) {
                throw new HttpException(422, ['message' => 'Validation failed', 'errors' => ['direction' => $error]]);
            }
            $board = $this->board($context, $this->id($request, 'boardId'), true);
            $column = $this->column($board, $this->id($request, 'columnId'));
            $neighborQuery = BoardColumn::query()->where('board_id', $board->id);
            $neighbor = $direction === 'left'
                ? $neighborQuery->where('position', '<', $column->position)->orderByDesc('position')->first()
                : $neighborQuery->where('position', '>', $column->position)->orderBy('position')->first();
            if ($neighbor !== null) {
                $old = (int) $column->position;
                $column->position = (int) BoardColumn::query()->where('board_id', $board->id)->max('position') + 1;
                $column->save();
                $column->position = (int) $neighbor->position;
                $neighbor->position = $old;
                $neighbor->save();
                $column->save();
            }
            return new Response(200, ['columns' => $this->all($board)]);
        });
    }

    private function column(Board $board, int $columnId): BoardColumn
    {
        $column = BoardColumn::query()->where('board_id', $board->id)->whereKey($columnId)->first();
        if ($column === null) {
            throw new HttpException(404, ['message' => 'Column not found']);
        }
        return $column;
    }

    private function all(Board $board): array
    {
        return BoardColumn::query()->where('board_id', $board->id)->orderBy('position')->get()->map(self::format(...))->all();
    }

    public static function format(BoardColumn $column): array
    {
        return ['id' => (int) $column->id, 'board_id' => (int) $column->board_id, 'title' => $column->name, 'position' => (int) $column->position];
    }
}
