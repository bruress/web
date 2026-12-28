<?php
declare(strict_types=1);

use Illuminate\Database\Capsule\Manager as Capsule;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;

return new class extends Migration {
    public function up(): void
    {
        Capsule::schema()->table('cards', static function (Blueprint $table): void {
            $table->jsonb('labels')->nullable();
            $table->date('due_date')->nullable();
        });
    }

    public function down(): void
    {
        Capsule::schema()->table('cards', static function (Blueprint $table): void {
            $table->dropColumn(['labels', 'due_date']);
        });
    }
};
