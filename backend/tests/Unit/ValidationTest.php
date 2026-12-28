<?php
declare(strict_types=1);

namespace Tests\Unit;

use App\Http\Validators\Direction;
use App\Http\Validators\DueDate;
use App\Http\Validators\Email;
use App\Http\Validators\Labels;
use App\Http\Validators\Text;
use PHPUnit\Framework\TestCase;

final class ValidationTest extends TestCase
{
    public function testTextEmailAndDirection(): void
    {
        self::assertNull((new Text())->error('Task'));
        self::assertNotNull((new Text())->error('  '));
        self::assertNull((new Email())->error('user@example.test'));
        self::assertNotNull((new Email())->error('invalid'));
        self::assertNull((new Direction())->error('left'));
        self::assertNotNull((new Direction())->error('up'));
    }

    public function testLabelsAndCalendarDate(): void
    {
        self::assertNull((new Labels())->error([['text' => 'Ready', 'color' => 'green']]));
        self::assertNotNull((new Labels())->error([['text' => 'Ready', 'color' => 'unknown']]));
        self::assertNotNull((new Labels())->error(array_fill(0, 6, ['text' => 'x', 'color' => 'red'])));
        self::assertNull((new DueDate())->error('2028-02-29'));
        self::assertNotNull((new DueDate())->error('2027-02-29'));
    }
}
