<?php

namespace App\Http\Controllers;

use App\Models\AbandonedCart;
use Illuminate\Http\Request;

/**
 * The cart lives only in the visitor's browser. The cart drawer reports it here
 * (resources/js/Components/CartDrawer.jsx) whenever it changes or the customer
 * types their name/phone, so the admin can see carts that were never sent
 * (Admin → سلات ما كمّلت) and remind the customer on WhatsApp.
 */
class CartSnapshotController extends Controller
{
    private const BOT_PATTERN = '/bot|crawl|spider|headless|lighthouse|curl|wget|python/i';

    public function store(Request $request)
    {
        $data = $request->validate([
            'vid'                => ['required', 'string', 'regex:/^[A-Za-z0-9-]{16,64}$/'],
            'name'               => 'nullable|string|max:100',
            'phone'              => 'nullable|string|max:30',
            'items'              => 'present|array|max:50',
            'items.*.name'       => 'required|string|max:200',
            'items.*.qty'        => 'required|integer|min:1|max:1000',
            'items.*.price'      => 'nullable|numeric',
            'items.*.product_id' => 'nullable|integer',
            'items.*.is_custom'  => 'nullable|boolean',
            'items.*.specs'      => 'nullable|array|max:30',
            'items.*.specs.*.label' => 'nullable|string|max:100',
            'items.*.specs.*.value' => 'nullable|string|max:300',
            'total'              => 'nullable|numeric|min:0',
            'done'               => 'nullable|in:ordered,whatsapp',
        ]);

        if ($request->user()?->isAdmin() || preg_match(self::BOT_PATTERN, (string) $request->userAgent())) {
            return response()->noContent();
        }

        // The device's current unfinished cart; a finished one is kept as is and
        // a later cart on the same device starts a new row.
        $cart = AbandonedCart::where('cart_key', $data['vid'])
            ->whereIn('status', ['open', 'contacted'])
            ->latest('id')
            ->first();

        if (! empty($data['done'])) {
            $cart?->update(['status' => $data['done']]);
            return response()->noContent();
        }

        if (empty($data['items'])) {
            // Customer emptied the cart: nothing left to remind them about.
            if ($cart?->status === 'open') $cart->delete();
            return response()->noContent();
        }

        $cart ??= new AbandonedCart(['cart_key' => $data['vid'], 'status' => 'open']);
        $cart->items = array_map(fn ($i) => [
            'name'       => $i['name'],
            'qty'        => $i['qty'],
            'price'      => $i['price'] ?? null,
            'product_id' => $i['product_id'] ?? null,
            'is_custom'  => (bool) ($i['is_custom'] ?? false),
            'specs'      => array_values(array_filter($i['specs'] ?? [], fn ($s) => ! empty($s['label']))),
        ], $data['items']);
        $cart->total = $data['total'] ?? 0;
        // Keep what they typed earlier if the field was cleared afterwards.
        if (filled($data['name'] ?? null)) $cart->name = trim($data['name']);
        if (filled($data['phone'] ?? null)) $cart->phone = trim($data['phone']);
        $cart->save();

        return response()->noContent();
    }
}
