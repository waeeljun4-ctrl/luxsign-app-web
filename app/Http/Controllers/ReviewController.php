<?php

namespace App\Http\Controllers;

use App\Models\Testimonial;
use App\Services\ImageCompressionService;
use Illuminate\Http\Request;
use Inertia\Inertia;

/** Public "write your review" link the owner sends to customers. Reviews publish straight away. */
class ReviewController extends Controller
{
    public function create()
    {
        return Inertia::render('ReviewForm');
    }

    public function store(Request $request, ImageCompressionService $imageCompressor)
    {
        // Hidden field real visitors never fill in; bots that fill every input get dropped silently.
        if (filled($request->input('website'))) {
            return redirect()->route('testimonials');
        }

        $data = $request->validate([
            'customer_name' => 'required|string|max:60',
            'city'          => 'nullable|string|max:60',
            'stars'         => 'required|integer|min:1|max:5',
            'text'          => 'required|string|min:5|max:800',
            'product_name'  => 'nullable|string|max:100',
            'image'         => 'nullable|image|max:10240',
        ], [], [
            'customer_name' => 'الاسم', 'stars' => 'التقييم', 'text' => 'رأيك', 'image' => 'الصورة',
        ]);

        if ($request->hasFile('image')) {
            $data['image'] = $imageCompressor->compressAndStore($request->file('image'), 'testimonials');
        }

        // Newest customer review first (sort_order is unsigned, so shift the rest down instead of going negative).
        Testimonial::query()->increment('sort_order');
        Testimonial::create([
            ...$data,
            'is_active'     => true,
            'from_customer' => true,
            'sort_order'    => 0,
        ]);

        return redirect()->route('testimonials')->with('success', 'شكرًا! رأيك انضاف ✅');
    }
}
