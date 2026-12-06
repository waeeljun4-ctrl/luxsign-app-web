<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AbandonedCart;
use Inertia\Inertia;

class AbandonedCartController extends Controller
{
    public function index()
    {
        return Inertia::render('Admin/AbandonedCarts', [
            'carts' => AbandonedCart::whereIn('status', ['open', 'contacted'])
                ->latest('updated_at')
                ->limit(300)
                ->get(),
        ]);
    }

    public function contacted(AbandonedCart $abandonedCart)
    {
        $abandonedCart->update(['status' => 'contacted', 'contacted_at' => now()]);
        return back();
    }

    public function destroy(AbandonedCart $abandonedCart)
    {
        $abandonedCart->delete();
        return back()->with('success', 'تم الحذف');
    }
}
