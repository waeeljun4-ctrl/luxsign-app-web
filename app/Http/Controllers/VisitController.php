<?php

namespace App\Http\Controllers;

use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * Page views reported by the browser itself (resources/js/visits.js), so
 * crawlers, uptime monitors and link prefetchers — which never run the page's
 * JavaScript — aren't counted, and one browser stays one visitor even when
 * its IP address changes between requests.
 */
class VisitController extends Controller
{
    private const BOT_PATTERN = '/bot|crawl|spider|slurp|curl|wget|python|headless|lighthouse|facebookexternalhit|meta-externalagent|whatsapp|telegram|preview|scan|http-client|okhttp|go-http|axios|node-fetch/i';

    public function store(Request $request)
    {
        $data = $request->validate([
            'vid'        => ['required', 'string', 'regex:/^[A-Za-z0-9-]{16,64}$/'],
            'path'       => ['required', 'string', 'max:255', 'regex:#^/(product/\d+|portfolio|testimonials)?$#'],
            'product_id' => 'nullable|integer',
            'landing'    => 'nullable|boolean',
            'ref'        => 'nullable|string|max:500',
            'utm'        => 'nullable|string|max:50',
            'fbclid'     => 'nullable|boolean',
        ]);

        $ua = (string) $request->userAgent();
        if ($request->user()?->isAdmin() || $ua === '' || preg_match(self::BOT_PATTERN, $ua)) {
            return response()->noContent();
        }

        // Palestine local day, so "today" on the dashboard matches the owner's day.
        $today = now('Asia/Hebron')->toDateString();

        DB::table('site_visits')->insert([
            'visited_on'   => $today,
            // Daily-rotating anonymous id per browser; no IP stored.
            'visitor_hash' => hash('sha256', $data['vid'].'|'.$today.'|'.config('app.key')),
            'path'         => $data['path'],
            'product_id'   => isset($data['product_id']) && Product::whereKey($data['product_id'])->exists() ? $data['product_id'] : null,
            'source'       => $this->source($request, $data, $ua),
            'created_at'   => now(),
        ]);

        return response()->noContent();
    }

    private function source(Request $request, array $data, string $ua): ?string
    {
        $utm = strtolower($data['utm'] ?? '');
        $ref = strtolower((string) parse_url($data['ref'] ?? '', PHP_URL_HOST));

        // Navigation inside the site itself isn't a traffic source.
        if ($utm === '' && $ref === strtolower($request->getHost())) $ref = '';

        // In-app browsers (Instagram/Facebook) often send no referrer, but do
        // identify themselves in the user agent; only the landing page carries the hint.
        $landing = ! empty($data['landing']);
        $hint = "$utm $ref ".(! empty($data['fbclid']) ? 'facebook ' : '').($landing ? strtolower($ua) : '');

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
