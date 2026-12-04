<?php

namespace App\Http\Controllers;

use App\Services\MetaConversions;
use Illuminate\Http\Request;

/** Relays browser pixel events to the Conversions API with the same event_id. */
class MetaEventController extends Controller
{
    private const EVENTS = ['PageView', 'ViewContent', 'AddToCart', 'InitiateCheckout', 'Lead', 'Contact'];

    public function store(Request $request, MetaConversions $meta)
    {
        $data = $request->validate([
            'event_name'  => 'required|in:'.implode(',', self::EVENTS),
            'event_id'    => 'required|string|max:64',
            'url'         => 'nullable|string|max:500',
            'custom_data' => 'nullable|array',
            'custom_data.value'        => 'nullable|numeric',
            'custom_data.currency'     => 'nullable|string|max:3',
            'custom_data.content_name' => 'nullable|string|max:200',
            'custom_data.content_type' => 'nullable|string|max:20',
            'custom_data.content_ids'  => 'nullable|array|max:50',
            'custom_data.content_ids.*' => 'string|max:20',
            'custom_data.num_items'    => 'nullable|integer',
        ]);

        if (! $request->user()?->isAdmin()) {
            $meta->send($request, $data['event_name'], $data['event_id'], $data['url'] ?? null, $data['custom_data'] ?? [],
                array_filter(['external_id' => MetaConversions::hash($request->user()?->id ? (string) $request->user()->id : null)]));
        }

        return response()->noContent();
    }
}
