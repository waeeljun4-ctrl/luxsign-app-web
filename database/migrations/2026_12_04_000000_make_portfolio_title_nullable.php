<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    // Photos added in bulk (or imported from products) don't need a title;
    // product_id links an imported photo back to its product page.
    public function up(): void
    {
        Schema::table('portfolio_projects', function (Blueprint $table) {
            $table->string('title')->nullable()->change();
            $table->foreignId('product_id')->nullable()->after('category')->constrained()->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('portfolio_projects', function (Blueprint $table) {
            $table->dropConstrainedForeignId('product_id');
            $table->string('title')->nullable(false)->change();
        });
    }
};
