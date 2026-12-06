<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AbandonedCart extends Model
{
    protected $fillable = ['cart_key', 'name', 'phone', 'items', 'total', 'status', 'contacted_at'];

    protected $casts = [
        'items'        => 'array',
        'total'        => 'float',
        'contacted_at' => 'datetime',
    ];
}
