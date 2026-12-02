<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('site_visits', function (Blueprint $table) {
            $table->id();
            $table->date('visited_on')->index();
            $table->char('visitor_hash', 64);
            $table->string('path', 255);
            $table->foreignId('product_id')->nullable()->constrained()->nullOnDelete();
            $table->string('source', 50)->nullable();
            $table->timestamp('created_at')->useCurrent();

            $table->index(['visited_on', 'visitor_hash']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('site_visits');
    }
};
