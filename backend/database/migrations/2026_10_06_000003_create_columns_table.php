<?php
declare(strict_types=1);

use Illuminate\Database\Capsule\Manager as Capsule;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;

return new class extends Migration {
    public function up(): void
    {
        Capsule::schema()->create('columns', static function (Blueprint $table): void {
            $table->bigIncrements('id');
            $table->unsignedBigInteger('board_id');
            $table->string('name', 255);
            $table->unsignedInteger('position');
            $table->timestamps();
            $table->unique(['board_id', 'position']);
        });
    }

    public function down(): void
    {
        Capsule::schema()->dropIfExists('columns');
    }
};
