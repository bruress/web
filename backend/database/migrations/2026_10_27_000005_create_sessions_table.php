<?php
declare(strict_types=1);

use Illuminate\Database\Capsule\Manager as Capsule;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;

return new class extends Migration {
    public function up(): void
    {
        Capsule::schema()->create('sessions', static function (Blueprint $table): void {
            $table->string('token_hash', 64)->primary();
            $table->unsignedBigInteger('user_id')->index();
            $table->timestampTz('created_at');
            $table->timestampTz('last_activity_at');
            $table->timestampTz('expires_at')->index();
        });
    }

    public function down(): void
    {
        Capsule::schema()->dropIfExists('sessions');
    }
};
