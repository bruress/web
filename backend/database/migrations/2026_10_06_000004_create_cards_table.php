<?php
declare(strict_types=1);

use Illuminate\Database\Capsule\Manager as Capsule;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;

return new class extends Migration {
    public function up(): void
    {
        Capsule::schema()->create('cards', static function (Blueprint $table): void {
            $table->bigIncrements('id');
            $table->unsignedBigInteger('board_id');
            $table->unsignedBigInteger('column_id');
            $table->string('name', 255);
            $table->text('content')->nullable();
            $table->unsignedInteger('position');
            $table->timestamps();
            $table->index(['board_id', 'column_id']);
            $table->unique(['column_id', 'position']);
        });
    }

    public function down(): void
    {
        Capsule::schema()->dropIfExists('cards');
    }
};
