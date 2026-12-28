<?php
declare(strict_types=1);

namespace Tests\Integration;

use Illuminate\Database\Capsule\Manager as Capsule;
use Tests\Support\ApiTestCase;

final class MigrationTest extends ApiTestCase
{
    public function testExpectedTablesAndVisualCardColumnsExist(): void
    {
        foreach (['users', 'boards', 'columns', 'cards', 'sessions', 'migrations'] as $table) {
            self::assertTrue(Capsule::schema()->hasTable($table), $table);
        }
        self::assertTrue(Capsule::schema()->hasColumns('cards', ['labels', 'due_date', 'position']));
        self::assertSame(6, Capsule::table('migrations')->count());
    }
}
