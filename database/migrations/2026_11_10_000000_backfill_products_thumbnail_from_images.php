<?php

use Illuminate\Database\Migrations\Migration;
use App\Models\Product;
use App\Models\ProductImage;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        $products = Product::whereNull('thumbnail')->orWhere('thumbnail', '')->get();
        foreach ($products as $product) {
            $primaryImage = ProductImage::where('product_id', $product->id)
                ->where('is_primary', true)
                ->value('image_path')
                ?? ProductImage::where('product_id', $product->id)->value('image_path');

            if ($primaryImage) {
                $product->updateQuietly(['thumbnail' => $primaryImage]);
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Non-destructive, leave thumbnails intact
    }
};
