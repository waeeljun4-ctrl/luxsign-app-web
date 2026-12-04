<?php

namespace App\Services;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

/**
 * Server-side copy of pixel events (Meta Conversions API). Each event
 * carries the same event_id as its browser twin so Meta deduplicates them.
 * Does nothing until META_PIXEL_ID and META_CAPI_TOKEN are set.
 */
class MetaConversions
{
    public function send(Request $request, string $event, string $eventId, ?string $sourceUrl = null, array $customData = [], array $userData = []): void
    {
        $pixelId = config('services.meta.pixel_id');
        $token = config('services.meta.capi_token');
        if (! $pixelId || ! $token) return;

        $payload = ['data' => [[
            'event_name'       => $event,
            'event_time'       => time(),
            'event_id'         => $eventId,
            'action_source'    => 'website',
            'event_source_url' => $sourceUrl ?: $request->headers->get('referer'),
            'user_data'        => array_filter([
                'client_ip_address' => $request->ip(),
                'client_user_agent' => $request->userAgent(),
                'fbp'               => $request->cookie('_fbp'),
                'fbc'               => $request->cookie('_fbc'),
                ...$userData,
            ]),
            'custom_data'      => (object) array_filter($customData, fn ($v) => $v !== null),
        ]]];
        if ($code = config('services.meta.test_event_code')) $payload['test_event_code'] = $code;

        // Sent after the response so the customer never waits on Meta.
        dispatch(function () use ($pixelId, $token, $payload) {
            $response = Http::timeout(8)->post("https://graph.facebook.com/v21.0/{$pixelId}/events?access_token={$token}", $payload);
            if ($response->failed()) {
                logger()->warning('Meta CAPI rejected event', ['status' => $response->status(), 'body' => $response->body()]);
            }
        })->afterResponse();
    }

    public static function hash(?string $value): ?string
    {
        $value = $value === null ? '' : mb_strtolower(trim($value));
        return $value === '' ? null : hash('sha256', $value);
    }

    /** Local 05x numbers may be Israeli (+972) or Palestinian (+970); send both so either can match. */
    public static function hashPhone(?string $phone): ?array
    {
        $digits = preg_replace('/\D+/', '', (string) $phone);
        if ($digits === '') return null;
        $variants = str_starts_with($digits, '0')
            ? ['972'.substr($digits, 1), '970'.substr($digits, 1)]
            : [$digits];
        return array_map(fn ($d) => hash('sha256', $d), $variants);
    }
}
