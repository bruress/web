<?php
declare(strict_types=1);

use App\Database;
use Illuminate\Database\Capsule\Manager as Capsule;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;

require __DIR__ . '/../vendor/autoload.php';

Database::boot();
if (!Capsule::schema()->hasTable('migrations')) {
    Capsule::schema()->create('migrations', static function (Blueprint $table): void {
        $table->bigIncrements('id');
        $table->string('migration')->unique();
        $table->unsignedInteger('batch');
    });
}

$files = glob(__DIR__ . '/../database/migrations/*.php') ?: [];
sort($files, SORT_STRING);
$batch = (int) Capsule::table('migrations')->max('batch') + 1;

foreach ($files as $file) {
    $name = basename($file, '.php');
    if (Capsule::table('migrations')->where('migration', $name)->exists()) {
        continue;
    }
    $migration = require $file;
    if (!$migration instanceof Migration) {
        throw new RuntimeException("Invalid migration: {$name}");
    }
    Capsule::connection()->transaction(static function () use ($migration, $name, $batch): void {
        $migration->up();
        Capsule::table('migrations')->insert(['migration' => $name, 'batch' => $batch]);
    });
    fwrite(STDOUT, "Applied {$name}\n");
}
