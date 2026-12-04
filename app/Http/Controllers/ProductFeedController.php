<?php

namespace App\Http\Controllers;

use App\Models\DiscountCampaign;
use App\Models\Product;

/**
 * Product catalog feed for Meta (and TikTok, which reads the same format).
 * Item ids are product ids — the same content_ids the pixels send — so ad
 * events match catalog items.
 */
class ProductFeedController extends Controller
{
    public function meta()
    {
        $products = DiscountCampaign::applyToProducts(
            Product::active()->with('category:id,name')->orderBy('sort_order')->get()
        );

        // Custom-order products are included only when the admin set a "starts from" price.
        $items = $products
            ->filter(fn (Product $p) => $p->image && (! $p->is_custom || ($p->show_min_price && $p->min_price > 0)))
            ->map(fn (Product $p) => $this->item($p, $p->is_custom ? (float) $p->min_price : $this->startingPrice($p)))
            ->filter()
            ->implode('');

        $xml = '<?xml version="1.0" encoding="UTF-8"?>'
            .'<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0"><channel>'
            .'<title>LuxSign 141</title><link>'.$this->e(url('/')).'</link><description>LuxSign 141</description>'
            .$items
            .'</channel></rss>';

        return response($xml, 200, ['Content-Type' => 'application/xml; charset=UTF-8']);
    }

    private function item(Product $p, float $price): ?string
    {
        if ($price <= 0) return null;

        $soldOut = $p->track_stock && $p->stock_quantity <= 0;
        // Only a plain fixed price has a meaningful "was" price to show as a sale.
        $onSale = $p->pricing_type === 'fixed' && $p->compare_price && $p->compare_price > $p->price;
        $images = array_slice(array_values(array_filter($p->images ?? [])), 0, 10);

        // A custom-order price is only a starting point; say so on the ad itself.
        $from = $p->is_custom ? 'يبدأ من '.rtrim(rtrim(number_format($price, 2, '.', ''), '0'), '.').'₪' : null;
        $title = trim($p->name);
        $description = trim($p->description ?: $p->name);

        $fields = [
            'g:id'           => (string) $p->id,
            'g:title'        => $from ? mb_substr($title, 0, 150 - mb_strlen($from) - 3).' — '.$from : mb_substr($title, 0, 150),
            'g:description'  => mb_substr($from ? "$from — السعر النهائي حسب المقاس والتفاصيل. $description" : $description, 0, 5000),
            'g:link'         => url('/product/'.$p->id),
            'g:image_link'   => url('/storage/'.$p->image),
            'g:availability' => $soldOut ? 'out of stock' : 'in stock',
            'g:condition'    => 'new',
            'g:price'        => number_format($onSale ? $p->compare_price : $price, 2, '.', '').' ILS',
            'g:brand'        => 'LuxSign 141',
        ];
        if ($onSale) $fields['g:sale_price'] = number_format($price, 2, '.', '').' ILS';
        if ($p->category?->name) $fields['g:product_type'] = $p->category->name;

        $out = '<item>';
        foreach ($fields as $tag => $value) $out .= "<$tag>".$this->e($value)."</$tag>";
        foreach ($images as $img) $out .= '<g:additional_image_link>'.$this->e(url('/storage/'.$img)).'</g:additional_image_link>';
        return $out.'</item>';
    }

    /** Mirrors getStartingPrice() in resources/js/Components/ProductCard.jsx. */
    private function startingPrice(Product $p): float
    {
        $price = match (true) {
            $p->pricing_type === 'sqm' => max(150, round(((($p->preset_sizes[0] ?? 60) / 100) ** 2) * $p->price)),
            $p->pricing_type === 'fixed_per_size' && ! empty($p->size_prices) => min($p->size_prices),
            $p->pricing_type === 'plate_qty' && ! empty($p->preset_sizes) => min($p->preset_sizes),
            default => $p->price,
        };

        return (float) ($p->show_min_price && $p->min_price !== null ? max($price, $p->min_price) : $price);
    }

    private function e(string $value): string
    {
        return htmlspecialchars($value, ENT_XML1 | ENT_QUOTES, 'UTF-8');
    }
}
