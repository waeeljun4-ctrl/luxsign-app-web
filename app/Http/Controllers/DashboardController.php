<?php

namespace App\Http\Controllers;

use App\Models\Order;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class DashboardController extends Controller
{
    public function index()
    {
        $orders = Order::latest()->get();

        // حساب الأكثر طلباً من JSON items
        $counts = [];
        foreach ($orders as $order) {
            foreach ($order->items ?? [] as $item) {
                $name = $item['name'] ?? '';
                if ($name) $counts[$name] = ($counts[$name] ?? 0) + 1;
            }
        }
        arsort($counts);
        $topProducts = collect(array_slice($counts, 0, 5, true))
            ->map(fn($count, $name) => ['name' => $name, 'orders_count' => $count])
            ->values();

        return Inertia::render('Admin/Dashboard', [
            'stats' => [
                'pending'     => $orders->where('status', 'pending')->count(),
                'in_progress' => $orders->where('status', 'in_progress')->count(),
                'delivered'   => $orders->where('status', 'delivered')->count(),
                'today_total' => (float) $orders->where('created_at', '>=', now()->startOfDay())->sum('total'),
                'abandoned_carts' => \App\Models\AbandonedCart::where('status', 'open')->count(),
            ],
            'recent_orders' => $orders->take(10)->values(),
            'top_products'  => $topProducts,
            'visitors'      => $this->visitorStats(),
        ]);
    }

    private function visitorStats(): array
    {
        $today = now('Asia/Hebron')->startOfDay();
        $from  = $today->copy()->subDays(29)->toDateString();

        // The visitor hash rotates daily, so a "visitor" is one person on one day.
        $daily = DB::table('site_visits')
            ->where('visited_on', '>=', $from)
            ->groupBy('visited_on')
            ->selectRaw('visited_on, COUNT(DISTINCT visitor_hash) AS visitors, COUNT(*) AS views')
            ->get()
            ->keyBy(fn ($r) => (string) $r->visited_on);

        $series = [];
        for ($d = $today->copy()->subDays(29); $d->lte($today); $d->addDay()) {
            $key = $d->toDateString();
            $series[] = [
                'date'     => $key,
                'visitors' => (int) ($daily[$key]->visitors ?? 0),
                'views'    => (int) ($daily[$key]->views ?? 0),
            ];
        }

        $monthStart = $today->copy()->startOfMonth();
        $lastMonthStart = $monthStart->copy()->subMonthNoOverflow();
        $yesterday = $today->copy()->subDay();

        // Each dashboard card is clickable and opens this summary for its period.
        $periods = [
            'today'      => ['label' => 'اليوم', ...$this->periodSummary($today, $today)],
            'yesterday'  => ['label' => 'أمس', ...$this->periodSummary($yesterday, $yesterday)],
            'last_7'     => ['label' => 'آخر 7 أيام', ...$this->periodSummary($today->copy()->subDays(6), $today)],
            'this_month' => ['label' => 'شهر '.$today->copy()->locale('ar')->translatedFormat('F'), ...$this->periodSummary($monthStart, $today)],
        ];

        return [
            'periods'         => $periods,
            'last_month'      => $this->periodSummary($lastMonthStart, $lastMonthStart->copy()->endOfMonth(), false)['visitors'],
            'last_month_name' => $lastMonthStart->copy()->locale('ar')->translatedFormat('F'),
            'recent'          => $this->todayVisits($today->toDateString()),
            'series'          => $series,
        ];
    }

    /** Visitors (one per device per day, summed over days), views, top pages and traffic sources for a date range. */
    private function periodSummary($start, $end, bool $details = true): array
    {
        $visitorKey = 'CONCAT(visited_on, visitor_hash)';
        $range = fn () => DB::table('site_visits')->whereBetween('visited_on', [$start->toDateString(), $end->toDateString()]);

        $totals = $range()->selectRaw("COUNT(DISTINCT $visitorKey) AS visitors, COUNT(*) AS views")->first();
        $summary = ['visitors' => (int) $totals->visitors, 'views' => (int) $totals->views];
        if (! $details) return $summary;

        $summary['pages'] = $range()
            ->leftJoin('products', 'products.id', '=', 'site_visits.product_id')
            ->groupBy('site_visits.path', 'products.name')
            ->selectRaw("site_visits.path, products.name AS product, COUNT(DISTINCT $visitorKey) AS visitors, COUNT(*) AS views")
            ->orderByDesc('visitors')->orderByDesc('views')
            ->limit(8)->get();

        $sources = $range()->whereNotNull('source')
            ->groupBy('source')
            ->selectRaw("source, COUNT(DISTINCT $visitorKey) AS visitors")
            ->orderByDesc('visitors')->get();
        $direct = max(0, $summary['visitors'] - (int) $sources->sum('visitors'));
        if ($direct > 0) $sources->push((object) ['source' => 'direct', 'visitors' => $direct]);
        $summary['sources'] = $sources->sortByDesc('visitors')->values();

        return $summary;
    }

    private function todayVisits(string $date): array
    {
        $rows = DB::table('site_visits')
            ->leftJoin('products', 'products.id', '=', 'site_visits.product_id')
            ->where('visited_on', $date)
            ->orderBy('site_visits.id')
            ->get(['site_visits.visitor_hash', 'site_visits.path', 'site_visits.source', 'site_visits.created_at', 'products.name as product_name']);

        // Number visitors in order of their first page today, so the owner
        // can follow one person's path without seeing any identifier.
        $numbers = [];
        foreach ($rows as $r) {
            $numbers[$r->visitor_hash] ??= count($numbers) + 1;
        }

        return $rows->reverse()->take(50)->map(fn ($r) => [
            'time'    => \Carbon\Carbon::parse($r->created_at)->setTimezone('Asia/Hebron')->format('H:i'),
            'visitor' => $numbers[$r->visitor_hash],
            'path'    => $r->path,
            'product' => $r->product_name,
            'source'  => $r->source,
        ])->values()->all();
    }
}
