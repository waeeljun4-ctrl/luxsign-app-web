<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0" />
    @php
        // Link-preview tags, rendered on the server because WhatsApp/Facebook don't run JS.
        // Product pages pass their own via withViewData('meta'); everything else gets store-wide tags.
        $meta = ($meta ?? []) + [
            'title'       => 'LuxSign 141 — قارمات ولوحات مضيئة',
            'description' => 'تصميم وتنفيذ قارمات ولوحات مضيئة LED وأحرف ديكور وCNC — توصيل لكل مناطق فلسطين.',
            'image'       => null,
            'url'         => url()->current(),
            'type'        => 'website',
        ];
        $meta['image'] ??= \Illuminate\Support\Facades\Cache::remember('og:default-image', 3600, function () {
            $cover = \App\Models\Product::active()->whereNotNull('image')->value('image');
            return $cover ? url('/storage/'.$cover) : null;
        });
    @endphp
    <title inertia>{{ $meta['title'] }}</title>
    <meta name="description" content="{{ $meta['description'] }}">
    <meta property="og:site_name" content="LuxSign 141">
    <meta property="og:locale" content="ar_AR">
    <meta property="og:type" content="{{ $meta['type'] }}">
    <meta property="og:title" content="{{ $meta['title'] }}">
    <meta property="og:description" content="{{ $meta['description'] }}">
    <meta property="og:url" content="{{ $meta['url'] }}">
    @if ($meta['image'])
        <meta property="og:image" content="{{ $meta['image'] }}">
        <meta property="og:image:alt" content="{{ $meta['title'] }}">
    @endif
    <meta name="twitter:card" content="summary_large_image">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;600;700;800;900&display=swap" rel="stylesheet">
    @viteReactRefresh
    @vite('resources/js/app.jsx')
    @inertiaHead
</head>
<body class="font-cairo bg-cream text-ink antialiased">
    @inertia
</body>
</html>
