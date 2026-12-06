<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('abandoned_carts', function (Blueprint $table) {
            $table->id();
            $table->string('cart_key', 64)->index();
            $table->string('name', 100)->nullable();
            $table->string('phone', 30)->nullable();
            $table->json('items');
            $table->decimal('total', 10, 2)->default(0);
            // open: still in the cart | contacted: admin reminded them |
            // ordered / whatsapp: the customer completed it (hidden from the list)
            $table->string('status', 20)->default('open')->index();
            $table->timestamp('contacted_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('abandoned_carts');
    }
};
