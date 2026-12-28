<?php
declare(strict_types=1);

namespace App\Http;

use App\Http\Validators\Content;
use App\Http\Validators\DueDate;
use App\Http\Validators\Labels;
use App\Http\Validators\PositiveInteger;
use App\Models\Board;
use App\Models\BoardColumn;
use App\Models\Card;
use App\Metrics;
use App\Session\Context;

final class CardController extends AuthorizedController
{
    public function list(Request $request): Response
    {
        return $this->withUser($request, false, function (Context $context) use ($request): Response {
            $board = $this->board($context, $this->id($request, 'boardId'));
            $cards = Card::query()
                ->where('cards.board_id', $board->id)
                ->join('columns', 'columns.id', '=', 'cards.column_id')
                ->orderBy('columns.position')
                ->orderBy('cards.position')
                ->select('cards.*')
                ->get();
            return new Response(200, ['cards' => $cards->map(self::format(...))->all()]);
        });
    }

    public function create(Request $request): Response
    {
        $response = $this->withUser($request, true, function (Context $context) use ($request): Response {
            $board = $this->board($context, $this->id($request, 'boardId'), true);
            $columnId = $this->columnId($request);
            $this->assertColumn($board, $columnId);
            $content = $this->content($request);
            $card = Card::query()->create([
                'board_id' => $board->id,
                'column_id' => $columnId,
                'name' => $this->title($request),
                'content' => $content,
                'labels' => $this->labels($request),
                'due_date' => $this->dueDate($request),
                'position' => (int) Card::query()->where('column_id', $columnId)->max('position') + 1,
            ]);
            return new Response(201, ['card' => self::format($card)]);
        });
        Metrics::cardCreated();
        return $response;
    }

    public function show(Request $request): Response
    {
        return $this->withUser($request, false, function (Context $context) use ($request): Response {
            $board = $this->board($context, $this->id($request, 'boardId'));
            return new Response(200, ['card' => self::format($this->card($board, $this->id($request, 'cardId')))]);
        });
    }

    public function update(Request $request): Response
    {
        return $this->withUser($request, true, function (Context $context) use ($request): Response {
            $board = $this->board($context, $this->id($request, 'boardId'), true);
            $card = $this->card($board, $this->id($request, 'cardId'));
            if (!array_intersect(['title', 'content', 'column_id', 'labels', 'due_date'], array_keys($request->body))) {
                throw new HttpException(422, ['message' => 'Validation failed', 'errors' => ['body' => 'No supported fields provided']]);
            }
            if (array_key_exists('title', $request->body)) {
                $card->name = $this->title($request);
            }
            if (array_key_exists('content', $request->body)) {
                $card->content = $this->content($request);
            }
            if (array_key_exists('labels', $request->body)) {
                $card->labels = $this->labels($request);
            }
            if (array_key_exists('due_date', $request->body)) {
                $card->due_date = $this->dueDate($request);
            }
            $moved = false;
            if (array_key_exists('column_id', $request->body)) {
                $targetId = $this->columnId($request);
                $this->assertColumn($board, $targetId);
                if ($targetId !== (int) $card->column_id) {
                    $sourceId = (int) $card->column_id;
                    $oldPosition = (int) $card->position;
                    $card->column_id = $targetId;
                    $card->position = (int) Card::query()->where('column_id', $targetId)->max('position') + 1;
                    $card->save();
                    $this->closeGap($sourceId, $oldPosition);
                    $moved = true;
                }
            }
            if (!$moved) {
                $card->save();
            }
            return new Response(200, ['card' => self::format($card)]);
        });
    }

    public function delete(Request $request): Response
    {
        return $this->withUser($request, true, function (Context $context) use ($request): Response {
            $board = $this->board($context, $this->id($request, 'boardId'), true);
            $card = $this->card($board, $this->id($request, 'cardId'));
            $columnId = (int) $card->column_id;
            $position = (int) $card->position;
            $card->delete();
            $this->closeGap($columnId, $position);
            return new Response(200, ['deleted' => true]);
        });
    }

    private function card(Board $board, int $cardId): Card
    {
        $card = Card::query()->where('board_id', $board->id)->whereKey($cardId)->first();
        if ($card === null) {
            throw new HttpException(404, ['message' => 'Card not found']);
        }
        return $card;
    }

    private function columnId(Request $request): int
    {
        $value = $request->body['column_id'] ?? null;
        $error = (new PositiveInteger())->error($value);
        if ($error !== null) {
            throw new HttpException(422, ['message' => 'Validation failed', 'errors' => ['column_id' => $error]]);
        }
        return $value;
    }

    private function assertColumn(Board $board, int $columnId): void
    {
        if (!BoardColumn::query()->where('board_id', $board->id)->whereKey($columnId)->exists()) {
            throw new HttpException(422, ['message' => 'Validation failed', 'errors' => ['column_id' => 'Column does not belong to this board']]);
        }
    }

    private function content(Request $request): ?string
    {
        $value = $request->body['content'] ?? null;
        $error = (new Content())->error($value);
        if ($error !== null) {
            throw new HttpException(422, ['message' => 'Validation failed', 'errors' => ['content' => $error]]);
        }
        return $value;
    }

    private function labels(Request $request): array
    {
        $value = $request->body['labels'] ?? [];
        $error = (new Labels())->error($value);
        if ($error !== null) {
            throw new HttpException(422, ['message' => 'Validation failed', 'errors' => ['labels' => $error]]);
        }
        return $value;
    }

    private function dueDate(Request $request): ?string
    {
        $value = $request->body['due_date'] ?? null;
        $error = (new DueDate())->error($value);
        if ($error !== null) {
            throw new HttpException(422, ['message' => 'Validation failed', 'errors' => ['due_date' => $error]]);
        }
        return $value;
    }

    private function closeGap(int $columnId, int $oldPosition): void
    {
        foreach (Card::query()->where('column_id', $columnId)->where('position', '>', $oldPosition)->orderBy('position')->get() as $remaining) {
            $remaining->position = (int) $remaining->position - 1;
            $remaining->save();
        }
    }

    public static function format(Card $card): array
    {
        return [
            'id' => (int) $card->id,
            'board_id' => (int) $card->board_id,
            'column_id' => (int) $card->column_id,
            'title' => $card->name,
            'content' => $card->content,
            'labels' => $card->labels ?? [],
            'due_date' => $card->due_date,
            'position' => (int) $card->position,
        ];
    }
}
