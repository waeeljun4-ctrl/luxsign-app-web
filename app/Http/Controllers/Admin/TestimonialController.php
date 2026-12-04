<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ReviewScreenshot;
use App\Models\Testimonial;
use App\Services\ImageCompressionService;
use App\Services\TranslationService;
use App\Services\VideoCompressionService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

class TestimonialController extends Controller
{
    public function index()
    {
        return Inertia::render('Admin/Testimonials', [
            'testimonials' => Testimonial::orderBy('sort_order')->get(),
            'screenshots'  => ReviewScreenshot::orderBy('sort_order')->get(['id', 'image', 'sort_order']),
            'reviewLink'   => route('review.create'),
        ]);
    }

    public function storeScreenshots(Request $request, ImageCompressionService $imageCompressor)
    {
        $data = $request->validate([
            'images'   => 'required|array|min:1|max:40',
            'images.*' => 'image|max:10240',
        ]);

        $sort = (int) ReviewScreenshot::max('sort_order');
        foreach ($request->file('images') as $file) {
            ReviewScreenshot::create([
                'image'      => $imageCompressor->compressAndStore($file, 'testimonials/screenshots'),
                'sort_order' => ++$sort,
            ]);
        }

        return back()->with('success', 'تمت إضافة '.count($data['images']).' سكرين شوت ✅');
    }

    public function reorderScreenshots(Request $request)
    {
        $ids = $request->validate(['ids' => 'required|array', 'ids.*' => 'integer'])['ids'];
        foreach (array_values($ids) as $i => $id) {
            ReviewScreenshot::whereKey($id)->update(['sort_order' => $i + 1]);
        }
        return back();
    }

    public function destroyScreenshot(ReviewScreenshot $reviewScreenshot)
    {
        Storage::disk('public')->delete($reviewScreenshot->image);
        $reviewScreenshot->delete();
        return back()->with('success', 'تم حذف السكرين شوت');
    }

    private function validateFields(): array
    {
        return [
            'customer_name'  => 'required|string|max:100',
            'city'           => 'nullable|string|max:60',
            'stars'          => 'required|integer|min:1|max:5',
            'text'           => 'required|string|max:800',
            'text_he'        => 'nullable|string|max:800',
            'text_en'        => 'nullable|string|max:800',
            'product_name'   => 'nullable|string|max:100',
            'image'          => 'nullable|image|max:10240',
            'video'          => 'nullable|mimetypes:video/mp4,video/quicktime,video/x-msvideo,video/webm|max:2097152',
            'sort_order'     => 'integer',
            'is_active'      => 'boolean',
        ];
    }

    public function store(Request $request, ImageCompressionService $imageCompressor, VideoCompressionService $videoCompressor, TranslationService $translator)
    {
        $data = $request->validate($this->validateFields());

        $data['text_he'] = $translator->translate($data['text'], 'he');
        $data['text_en'] = $translator->translate($data['text'], 'en');

        if ($request->hasFile('image')) {
            $data['image'] = $imageCompressor->compressAndStore($request->file('image'), 'testimonials');
        }
        if ($request->hasFile('video')) {
            $data['video'] = $videoCompressor->compressAndStore($request->file('video'), 'testimonials/videos');
        }

        Testimonial::create($data);
        return back()->with('success', 'تمت إضافة رأي الزبون ✅');
    }

    public function update(Request $request, Testimonial $testimonial)
    {
        $imageCompressor = app(ImageCompressionService::class);
        $videoCompressor = app(VideoCompressionService::class);
        $translator = app(TranslationService::class);
        $data = $request->validate($this->validateFields());
        // The form always posts image/video (null unless re-uploaded); only a real upload replaces them.
        unset($data['image'], $data['video']);

        $data['text_he'] = $translator->translate($data['text'], 'he');
        $data['text_en'] = $translator->translate($data['text'], 'en');

        if ($request->hasFile('image')) {
            if ($testimonial->image) Storage::disk('public')->delete($testimonial->image);
            $data['image'] = $imageCompressor->compressAndStore($request->file('image'), 'testimonials');
        }
        if ($request->hasFile('video')) {
            if ($testimonial->video) Storage::disk('public')->delete($testimonial->video);
            $data['video'] = $videoCompressor->compressAndStore($request->file('video'), 'testimonials/videos');
        }

        $testimonial->update($data);
        return back()->with('success', 'تم تحديث رأي الزبون ✅');
    }

    public function destroyImage(Testimonial $testimonial)
    {
        if ($testimonial->image) {
            Storage::disk('public')->delete($testimonial->image);
            $testimonial->update(['image' => null]);
        }
        return back()->with('success', 'تم حذف الصورة');
    }

    public function destroyVideo(Testimonial $testimonial)
    {
        if ($testimonial->video) {
            Storage::disk('public')->delete($testimonial->video);
            $testimonial->update(['video' => null]);
        }
        return back()->with('success', 'تم حذف الفيديو');
    }

    public function destroy(Testimonial $testimonial)
    {
        if ($testimonial->image) Storage::disk('public')->delete($testimonial->image);
        if ($testimonial->video) Storage::disk('public')->delete($testimonial->video);
        $testimonial->delete();
        return back()->with('success', 'تم حذف الرأي');
    }
}
