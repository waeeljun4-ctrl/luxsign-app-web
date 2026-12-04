<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SecurityHeaders
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        $response->headers->set('X-Frame-Options', 'DENY');
        $response->headers->set('X-Content-Type-Options', 'nosniff');
        $response->headers->set('Referrer-Policy', 'strict-origin-when-cross-origin');
        $response->headers->set('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');

        // Fonts load from Google Fonts (see resources/views/app.blade.php);
        // the chat widget now calls Anthropic through /chat (same-origin)
        // instead of directly from the browser, so no external connect-src
        // allowance is needed anymore.
        $response->headers->set('Content-Security-Policy', implode('; ', [
            "default-src 'self'",
            // facebook.*: Meta Pixel, tiktok*: TikTok Pixel (resources/js/meta.js)
            "script-src 'self' https://connect.facebook.net https://analytics.tiktok.com",
            "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
            "font-src 'self' https://fonts.gstatic.com",
            "img-src 'self' data: blob: https://www.facebook.com https://analytics.tiktok.com",
            "connect-src 'self' https://www.facebook.com https://connect.facebook.net https://analytics.tiktok.com https://analytics-ipv6.tiktokw.us",
            "frame-ancestors 'none'",
        ]));

        return $response;
    }
}
