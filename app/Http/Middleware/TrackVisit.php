<?php

namespace App\Http\Middleware;

use App\Models\Product;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

class TrackVisit
{
    private const BOT_PATTERN = '/bot|crawl|spider|slurp|curl|wget|python|headless|lighthouse|facebookexternalhit|whatsapp|telegram|preview|scan|http-client|okhttp|go-http|axios|node-fetch/i';

    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        if ($this->shouldTrack($request, $response)) {
            try {
                $this->record($request);
            } catch (\Throwable $e) {
                report($e);
            }
        }

        return $response;
    }

    private function shouldTrack(Request $request, Response $response): bool
    {
        if (! $request->isMethod('GET') || $response->getStatusCode() !== 200) return false;
        if ($request->user()?->isAdmin()) return false;

        $ua = (string) $request->userAgent();
        if ($ua === '' || preg_match(self::BOT_PATTERN, $ua)) return false;

        // Inertia/browser link prefetches aren't real page views.
        $purpose = strtolower($request->header('Purpose', '') . $request->header('Sec-Purpose', ''));
        return ! str_contains($purpose, 'prefetch');
    }

    private function record(Request $request): void
    {
        // Palestine local day, so "today" on the dashboard matches the owner's day.
        $today = now('Asia/Hebron')->toDateString();

        // Daily-rotating anonymous id: counts unique visitors without storing IPs.
        $hash = hash('sha256', $request->ip() . '|' . $request->userAgent() . '|' . $today . '|' . config('app.key'));

        $product = $request->route('product');

        DB::table('site_visits')->insert([
            'visited_on'   => $today,
            'visitor_hash' => $hash,
            'path'         => substr('/' . ltrim($request->path(), '/'), 0, 255),
            'product_id'   => $product instanceof Product ? $product->id : null,
            'source'       => $this->source($request),
            'created_at'   => now(),
        ]);
    }

    private function source(Request $request): ?string
    {
        $utm = strtolower((string) $request->query('utm_source', ''));
        $ref = strtolower((string) parse_url((string) $request->headers->get('referer'), PHP_URL_HOST));

        // Navigation inside the site itself isn't a traffic source.
        if ($utm === '' && $ref === strtolower($request->getHost())) return null;

        // In-app browsers (Instagram/Facebook) often send no referer, but do
        // identify themselves in the user agent.
        $ua = strtolower((string) $request->userAgent());
        $hint = "$utm $ref " . ($request->has('fbclid') ? 'facebook ' : '') . $ua;

        $sources = [
            'instagram' => ['instagram'],
            'facebook'  => ['facebook', 'fban', 'fbav', 'fb.com'],
            'tiktok'    => ['tiktok', 'musical_ly'],
            'google'    => ['google'],
            'whatsapp'  => ['whatsapp', 'wa.me'],
        ];
        foreach ($sources as $name => $needles) {
            foreach ($needles as $n) {
                if (str_contains($hint, $n)) return $name;
            }
        }

        $other = $utm !== '' ? $utm : $ref;
        return $other === '' ? null : substr($other, 0, 50);
    }
}
