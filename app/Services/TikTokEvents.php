<?php

namespace App\Services;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

/**
 * Server-side copy of TikTok pixel events (Events API). Shares the browser
 * event's event_id so TikTok deduplicates. Takes Meta-style event names and
 * params (the site tracks once, in Meta's vocabulary) and maps them.
 * Does nothing until TIKTOK_PIXEL_ID and TIKTOK_ACCESS_TOKEN are set.
 */
class TikTokEvents
{
    public const EVENT_MAP = [
        'ViewContent'      => 'ViewContent',
        'AddToCart'        => 'AddToCart',
        'InitiateCheckout' => 'InitiateCheckout',
        'Purchase'         => 'CompletePayment',
        'Lead'             => 'PlaceAnOrder',
        'Contact'          => 'Contact',
    ];

    public function send(Request $request, string $metaEvent, string $eventId, ?string $url = null, array $params = [], array $user = []): void
    {
        $pixelId = config('services.tiktok.pixel_id');
        $token = config('services.tiktok.access_token');
        $event = self::EVENT_MAP[$metaEvent] ?? null;
        if (! $pixelId || ! $token || ! $event) return;

        $properties = array_filter([
            'contents'     => array_map(fn ($id) => ['content_id' => (string) $id, 'content_type' => 'product'], $params['content_ids'] ?? []) ?: null,
            'content_type' => 'product',
            'currency'     => $params['currency'] ?? null,
            'value'        => isset($params['value']) ? (float) $params['value'] : null,
            'order_id'     => $params['order_id'] ?? null,
        ], fn ($v) => $v !== null);

        $payload = [
            'event_source'    => 'web',
            'event_source_id' => $pixelId,
            'data'            => [[
                'event'      => $event,
                'event_time' => time(),
                'event_id'   => $eventId,
                'user'       => array_filter([
                    'ip'         => $request->ip(),
                    'user_agent' => $request->userAgent(),
                    'ttp'        => $request->cookie('_ttp'),
                    'ttclid'     => $request->cookie('ttclid'),
                    ...$user,
                ]),
                'properties' => (object) $properties,
                'page'       => ['url' => $url ?: $request->headers->get('referer') ?: url('/')],
            ]],
        ];
        if ($code = config('services.tiktok.test_event_code')) $payload['test_event_code'] = $code;

        dispatch(function () use ($token, $payload) {
            $response = Http::timeout(8)->withHeaders(['Access-Token' => $token])
                ->post('https://business-api.tiktok.com/open_api/v1.3/event/track/', $payload);
            if ($response->failed() || $response->json('code') !== 0) {
                logger()->warning('TikTok Events API rejected event', ['status' => $response->status(), 'body' => $response->body()]);
            }
        })->afterResponse();
    }

    /** E.164 then SHA-256. 056/059 are Palestinian (+970) operators; other 05x are Israeli (+972). */
    public static function hashPhone(?string $phone): ?string
    {
        $digits = preg_replace('/\D+/', '', (string) $phone);
        if ($digits === '') return null;
        if (str_starts_with($digits, '0')) {
            $local = substr($digits, 1);
            $digits = (str_starts_with($local, '56') || str_starts_with($local, '59') ? '970' : '972').$local;
        }
        return hash('sha256', '+'.$digits);
    }
}
