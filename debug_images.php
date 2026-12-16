<?php
require __DIR__ . '/vendor/autoload.php';
$app = require __DIR__ . '/bootstrap/app.php';
$app->make('Illuminate\Contracts\Console\Kernel')->bootstrap();

foreach (App\Models\Product::with('images')->take(5)->get() as $p) {
    echo "P #{$p->id} raw_thumb={$p->getRawOriginal('thumbnail')} attr_thumb={$p->thumbnail} images_count={$p->images->count()}\n";
    foreach ($p->images as $img) {
        echo "  - image ID={$img->id} path={$img->image_path} is_primary=" . ($img->is_primary ? 'true' : 'false') . "\n";
    }
}
