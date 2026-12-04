<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\PortfolioProject;
use App\Models\Product;
use App\Services\ImageCompressionService;
use App\Services\TranslationService;
use App\Services\VideoCompressionService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

class PortfolioController extends Controller
{
    public function index()
    {
        return Inertia::render('Admin/Portfolio', [
            'projects' => PortfolioProject::orderBy('sort_order')->get(),
        ]);
    }

    private function validateFields(): array
    {
        return [
            'title'           => 'nullable|string|max:100',
            'title_he'        => 'nullable|string|max:150',
            'title_en'        => 'nullable|string|max:150',
            'description'     => 'nullable|string|max:500',
            'description_he'  => 'nullable|string|max:500',
            'description_en'  => 'nullable|string|max:500',
            'category'        => 'nullable|string|max:50',
            'image'           => 'nullable|image|max:10240',
            'video'           => 'nullable|mimetypes:video/mp4,video/quicktime,video/x-msvideo,video/webm|max:2097152',
            'sort_order'      => 'integer',
            'is_active'       => 'boolean',
        ];
    }

    public function store(Request $request, ImageCompressionService $imageCompressor, VideoCompressionService $videoCompressor, TranslationService $translator)
    {
        $data = $request->validate($this->validateFields());

        $data['title_he'] = $translator->translate($data['title'] ?? null, 'he');
        $data['title_en'] = $translator->translate($data['title'] ?? null, 'en');
        $data['description_he'] = $translator->translate($data['description'] ?? null, 'he');
        $data['description_en'] = $translator->translate($data['description'] ?? null, 'en');

        if ($request->hasFile('image')) {
            $data['image'] = $imageCompressor->compressAndStore($request->file('image'), 'portfolio');
        }
        if ($request->hasFile('video')) {
            $data['video'] = $videoCompressor->compressAndStore($request->file('video'), 'portfolio/videos');
        }

        PortfolioProject::create($data);
        return back()->with('success', 'تمت إضافة العمل ✅');
    }

    /** Many photos at once: each becomes its own portfolio item (title/category optional, shared). */
    public function storeMany(Request $request, ImageCompressionService $imageCompressor, TranslationService $translator)
    {
        $data = $request->validate([
            'images'   => 'required|array|min:1|max:40',
            'images.*' => 'image|max:10240',
            'title'    => 'nullable|string|max:100',
            'category' => 'nullable|string|max:50',
        ]);

        $title = $data['title'] ?? null;
        $shared = [
            'title'    => $title,
            'title_he' => $translator->translate($title, 'he'),
            'title_en' => $translator->translate($title, 'en'),
            'category' => $data['category'] ?? null,
            'is_active' => true,
        ];
        $sort = (int) PortfolioProject::max('sort_order');

        foreach ($request->file('images') as $file) {
            PortfolioProject::create([
                ...$shared,
                'image'      => $imageCompressor->compressAndStore($file, 'portfolio'),
                'sort_order' => ++$sort,
            ]);
        }

        return back()->with('success', 'تمت إضافة '.count($data['images']).' صورة للمعرض ✅');
    }

    /** Adds every product photo not already in the portfolio, in random order, after the existing items. */
    public function importProducts()
    {
        $existing = PortfolioProject::whereNotNull('image')->pluck('image')->flip();
        $photos = Product::active()->with('category:id,name')->get(['id', 'name', 'name_he', 'name_en', 'category_id', 'image', 'images'])
            ->flatMap(fn (Product $p) => collect([$p->image, ...($p->images ?? [])])->filter()->map(fn ($path) => [
                'title' => $p->name, 'title_he' => $p->name_he, 'title_en' => $p->name_en,
                'category' => $p->category?->name, 'product_id' => $p->id, 'image' => $path,
            ]))
            ->unique('image')
            ->reject(fn ($row) => isset($existing[$row['image']]))
            ->shuffle();

        $sort = (int) PortfolioProject::max('sort_order');
        foreach ($photos as $row) {
            PortfolioProject::create([...$row, 'is_active' => true, 'sort_order' => ++$sort]);
        }

        return back()->with('success', $photos->isEmpty() ? 'كل صور المنتجات موجودة بالمعرض من قبل' : 'تمت إضافة '.$photos->count().' صورة من المنتجات ✅');
    }

    public function reorder(Request $request)
    {
        $ids = $request->validate(['ids' => 'required|array', 'ids.*' => 'integer'])['ids'];
        foreach (array_values($ids) as $i => $id) {
            PortfolioProject::whereKey($id)->update(['sort_order' => $i + 1]);
        }
        return back();
    }

    /** Imported product photos share the product's file; only delete files the portfolio owns. */
    private function deleteOwnFile(?string $path): void
    {
        if ($path && str_starts_with($path, 'portfolio/')) Storage::disk('public')->delete($path);
    }

    public function update(Request $request, PortfolioProject $portfolioProject)
    {
        $imageCompressor = app(ImageCompressionService::class);
        $videoCompressor = app(VideoCompressionService::class);
        $translator = app(TranslationService::class);
        $data = $request->validate($this->validateFields());
        // The form always posts image/video (null unless re-uploaded); only a real upload replaces them.
        unset($data['image'], $data['video']);

        $data['title_he'] = $translator->translate($data['title'] ?? null, 'he');
        $data['title_en'] = $translator->translate($data['title'] ?? null, 'en');
        $data['description_he'] = $translator->translate($data['description'] ?? null, 'he');
        $data['description_en'] = $translator->translate($data['description'] ?? null, 'en');

        if ($request->hasFile('image')) {
            if ($portfolioProject->image) $this->deleteOwnFile($portfolioProject->image);
            $data['image'] = $imageCompressor->compressAndStore($request->file('image'), 'portfolio');
        }
        if ($request->hasFile('video')) {
            if ($portfolioProject->video) Storage::disk('public')->delete($portfolioProject->video);
            $data['video'] = $videoCompressor->compressAndStore($request->file('video'), 'portfolio/videos');
        }

        $portfolioProject->update($data);
        return back()->with('success', 'تم تحديث العمل ✅');
    }

    public function destroyImage(PortfolioProject $portfolioProject)
    {
        if ($portfolioProject->image) {
            $this->deleteOwnFile($portfolioProject->image);
            $portfolioProject->update(['image' => null]);
        }
        return back()->with('success', 'تم حذف الصورة');
    }

    public function destroyVideo(PortfolioProject $portfolioProject)
    {
        if ($portfolioProject->video) {
            Storage::disk('public')->delete($portfolioProject->video);
            $portfolioProject->update(['video' => null]);
        }
        return back()->with('success', 'تم حذف الفيديو');
    }

    public function destroy(PortfolioProject $portfolioProject)
    {
        if ($portfolioProject->image) $this->deleteOwnFile($portfolioProject->image);
        if ($portfolioProject->video) Storage::disk('public')->delete($portfolioProject->video);
        $portfolioProject->delete();
        return back()->with('success', 'تم حذف العمل');
    }
}
