<?php

namespace App\Http\Controllers;

use App\Services\MetaConversions;
use App\Services\TikTokEvents;
use Illuminate\Http\Request;

/**
 * Relays browser pixel events to the Meta Conversions API and the TikTok
 * Events API, each with the browser event's event_id for deduplication.
 */
class MetaEventController extends Controller
{
    private const EVENTS = ['PageView', 'ViewContent', 'AddToCart', 'InitiateCheckout', 'Lead', 'Contact'];

    public function store(Request $request, MetaConversions $meta, TikTokEvents $tiktok)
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

        $user = $request->user();
        if (! $user?->isAdmin()) {
            $externalId = MetaConversions::hash($user?->id ? (string) $user->id : null);
            $params = $data['custom_data'] ?? [];
            $url = $data['url'] ?? null;

            $meta->send($request, $data['event_name'], $data['event_id'], $url, $params, array_filter(['external_id' => $externalId]));
            $tiktok->send($request, $data['event_name'], $data['event_id'], $url, $params, array_filter(['external_id' => $externalId]));
        }

        return response()->noContent();
    }
}
