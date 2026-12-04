<?php

namespace App\Support;

use App\Models\PortfolioProject;
use App\Models\Product;
use Illuminate\Support\Facades\Storage;

/**
 * Product photos and portfolio items can point at the same stored file
 * (photos are copied between them by path), so a file is only deleted once
 * nothing else references it.
 */
class MediaFiles
{
    public static function deleteIfUnused(?string $path, ?int $ignoreProductId = null, ?int $ignorePortfolioId = null): void
    {
        if (! $path) return;

        $inPortfolio = PortfolioProject::where(fn ($q) => $q->where('image', $path)->orWhere('video', $path))
            ->when($ignorePortfolioId, fn ($q, $id) => $q->whereKeyNot($id))
            ->exists();

        $inProducts = Product::where(fn ($q) => $q->where('image', $path)->orWhere('video', $path)->orWhereJsonContains('images', $path))
            ->when($ignoreProductId, fn ($q, $id) => $q->whereKeyNot($id))
            ->exists();

        if (! $inPortfolio && ! $inProducts) Storage::disk('public')->delete($path);
    }
}
