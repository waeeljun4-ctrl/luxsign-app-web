<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Screenshots of customer chats / page comments shown on the reviews page.
        Schema::create('review_screenshots', function (Blueprint $table) {
            $table->id();
            $table->string('image');
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
        });

        // Reviews customers write themselves through the public /review link.
        Schema::table('testimonials', function (Blueprint $table) {
            $table->boolean('from_customer')->default(false)->after('is_active');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('review_screenshots');
        Schema::table('testimonials', function (Blueprint $table) {
            $table->dropColumn('from_customer');
        });
    }
};
