<?php

namespace App\Http\Controllers\Vendor;

use App\Http\Controllers\Controller;
use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\ProductImage;
use App\Services\AdminNotificationService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class VendorProductController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $stores = $user->stores()->withCount('products')->latest()->get();
        $storeIds = $stores->pluck('id');

        $selectedStoreId = $request->filled('store_id') ? (int) $request->input('store_id') : null;

        $query = Product::query()
            ->with([
                'store:id,name,slug',
                'category:id,name',
                'brand:id,name',
                'images:id,product_id,image_path,variant_color,is_primary,order',
            ]);

        if ($selectedStoreId && in_array($selectedStoreId, $storeIds->toArray(), true)) {
            $query->where('store_id', $selectedStoreId);
        } else {
            $query->whereIn('store_id', $storeIds);
        }

        $products = $query->latest()->get();

        $categories = Category::where('is_active', true)->get(['id', 'name']);
        $brands = Brand::where('is_active', true)->get(['id', 'name']);

        return Inertia::render('vendor/products/index', [
            'products' => $products,
            'categories' => $categories,
            'brands' => $brands,
            'stores' => $stores,
            'store' => $stores->first(),
            'selectedStoreId' => $selectedStoreId,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        $userStoreIds = $user->stores()->pluck('id')->toArray();

        if (! $request->filled('store_id')) {
            $defaultStoreId = $user->store?->id ?? $user->stores()->first()?->id;
            if ($defaultStoreId) {
                $request->merge(['store_id' => $defaultStoreId]);
            }
        }

        $validated = $request->validate([
            'store_id' => 'required|exists:stores,id',
            'name_en' => 'required|string|max:255',
            'name_ar' => 'required|string|max:255',
            'description_en' => 'required|string',
            'description_ar' => 'required|string',
            'short_description_en' => 'nullable|string|max:500',
            'short_description_ar' => 'nullable|string|max:500',
            'category_id' => 'required|exists:categories,id',
            'brand_id' => 'nullable|exists:brands,id',
            'sku' => 'required|string|max:100|unique:products,sku',
            'price' => 'required|numeric|min:0.01',
            'compare_at_price' => 'nullable|numeric|min:0.01',
            'stock_quantity' => 'required|integer|min:0',
            'status' => 'nullable|in:draft,published,active,declined,archived',
            'image' => 'nullable|string',
            'image_file' => 'nullable|image|mimes:jpeg,png,jpg,webp,gif,svg|max:5120',
            'variants' => 'nullable',
            'gallery_images' => 'nullable',
        ]);

        if (! in_array((int) $validated['store_id'], $userStoreIds, true)) {
            abort(403, 'Unauthorized store selection.');
        }

        $imagePath = null;
        if ($request->hasFile('image_file')) {
            $path = $request->file('image_file')->store('uploads/products', 'public');
            $imagePath = Storage::url($path);
        } elseif ($request->hasFile('image')) {
            $path = $request->file('image')->store('uploads/products', 'public');
            $imagePath = Storage::url($path);
        } elseif (! empty($validated['image'])) {
            $imagePath = $validated['image'];
        }

        $slug = Str::slug($validated['name_en']);
        $originalSlug = $slug;
        $count = 1;
        while (Product::where('slug', $slug)->exists()) {
            $slug = "{$originalSlug}-{$count}";
            $count++;
        }

        $newProduct = Product::create([
            'store_id' => (int) $validated['store_id'],
            'category_id' => $validated['category_id'],
            'brand_id' => $validated['brand_id'] ?? null,
            'name' => [
                'en' => $validated['name_en'],
                'ar' => $validated['name_ar'],
            ],
            'slug' => $slug,
            'description' => [
                'en' => $validated['description_en'],
                'ar' => $validated['description_ar'],
            ],
            'short_description' => [
                'en' => $validated['short_description_en'] ?? '',
                'ar' => $validated['short_description_ar'] ?? '',
            ],
            'sku' => $validated['sku'],
            'price' => $validated['price'],
            'compare_at_price' => $validated['compare_at_price'] ?? null,
            'stock_quantity' => $validated['stock_quantity'],
            'status' => 'draft', // Newly created products by vendors are always draft until admin approves
        ]);

        $this->syncGalleryAndVariants(
            $newProduct,
            $request->input('variants'),
            $request->input('gallery_images'),
            $imagePath
        );

        AdminNotificationService::notifyAllAdmins(
            type: 'product_created',
            title: "New Product Pending Approval: {$validated['name_en']}",
            message: "Vendor {$user->name} submitted product '{$validated['name_en']}' for catalog review.",
            url: "/admin/products/{$newProduct->id}",
            meta: ['product_id' => $newProduct->id, 'vendor_id' => $user->id]
        );

        return redirect()->back()->with('status', 'Product created as draft. It will be published once approved by an administrator.');
    }

    public function update(Request $request, Product $product): RedirectResponse
    {
        $user = $request->user();
        $userStoreIds = $user->stores()->pluck('id')->toArray();

        // Ensure this product belongs to one of this vendor's stores
        if (! in_array((int) $product->store_id, $userStoreIds, true)) {
            abort(403, 'Unauthorized product access.');
        }

        $validated = $request->validate([
            'store_id' => 'nullable|exists:stores,id',
            'name_en' => 'required|string|max:255',
            'name_ar' => 'required|string|max:255',
            'description_en' => 'required|string',
            'description_ar' => 'required|string',
            'short_description_en' => 'nullable|string|max:500',
            'short_description_ar' => 'nullable|string|max:500',
            'category_id' => 'required|exists:categories,id',
            'brand_id' => 'nullable|exists:brands,id',
            'sku' => 'required|string|max:100|unique:products,sku,'.$product->id,
            'price' => 'required|numeric|min:0.01',
            'compare_at_price' => 'nullable|numeric|min:0.01',
            'stock_quantity' => 'required|integer|min:0',
            'status' => 'nullable|in:draft,published,active,declined,archived',
            'image' => 'nullable|string',
            'image_file' => 'nullable|image|mimes:jpeg,png,jpg,webp,gif,svg|max:5120',
            'variants' => 'nullable',
            'gallery_images' => 'nullable',
        ]);

        $imagePath = null;
        if ($request->hasFile('image_file')) {
            $path = $request->file('image_file')->store('uploads/products', 'public');
            $imagePath = Storage::url($path);
        } elseif ($request->hasFile('image')) {
            $path = $request->file('image')->store('uploads/products', 'public');
            $imagePath = Storage::url($path);
        } elseif (! empty($validated['image'])) {
            $imagePath = $validated['image'];
        }

        $targetStoreId = ! empty($validated['store_id']) ? (int) $validated['store_id'] : $product->store_id;
        if (! in_array($targetStoreId, $userStoreIds, true)) {
            abort(403, 'Unauthorized target store.');
        }

        $product->update([
            'store_id' => $targetStoreId,
            'category_id' => $validated['category_id'],
            'brand_id' => $validated['brand_id'] ?? null,
            'name' => [
                'en' => $validated['name_en'],
                'ar' => $validated['name_ar'],
            ],
            'description' => [
                'en' => $validated['description_en'],
                'ar' => $validated['description_ar'],
            ],
            'short_description' => [
                'en' => $validated['short_description_en'] ?? '',
                'ar' => $validated['short_description_ar'] ?? '',
            ],
            'sku' => $validated['sku'],
            'price' => $validated['price'],
            'compare_at_price' => $validated['compare_at_price'] ?? null,
            'stock_quantity' => $validated['stock_quantity'],
            'status' => 'draft', // Updates require admin re-approval
        ]);

        $this->syncGalleryAndVariants(
            $product,
            $request->input('variants'),
            $request->input('gallery_images'),
            $imagePath
        );

        AdminNotificationService::notifyAllAdmins(
            type: 'product_updated',
            title: "Product Updated: {$validated['name_en']}",
            message: "Vendor {$user->name} updated product '{$validated['name_en']}'.",
            url: "/admin/products/{$product->id}",
            meta: ['product_id' => $product->id, 'vendor_id' => $user->id]
        );

        return redirect()->back()->with('status', 'Product updated and submitted for administrator review.');
    }

    /**
     * Synchronize multiple product images and bilingual variant options (Colors, Sizes, Configurations).
     */
    private function syncGalleryAndVariants(Product $product, mixed $variantsInput, mixed $galleryImagesInput, ?string $fallbackImage = null): void
    {
        // 1. Parse variants
        $variants = is_string($variantsInput) ? json_decode($variantsInput, true) : $variantsInput;
        if (! is_array($variants)) {
            $variants = null;
        }

        // Clean and normalize variants
        if ($variants) {
            $cleanedVariants = [];
            if (! empty($variants['colors']) && is_array($variants['colors'])) {
                $cleanedVariants['colors'] = array_values(array_map(function ($c) {
                    $val = ! empty($c['value']) ? Str::slug($c['value']) : Str::slug($c['name_en'] ?? $c['name']['en'] ?? 'color');
                    return [
                        'name' => [
                            'en' => $c['name_en'] ?? $c['name']['en'] ?? $val,
                            'ar' => $c['name_ar'] ?? $c['name']['ar'] ?? ($c['name_en'] ?? $val),
                        ],
                        'value' => $val,
                        'hex' => $c['hex'] ?? '#000000',
                        'image' => $c['image'] ?? null,
                    ];
                }, $variants['colors']));
            }
            if (! empty($variants['sizes']) && is_array($variants['sizes'])) {
                $cleanedVariants['sizes'] = array_values(array_map(function ($s) {
                    $val = ! empty($s['value']) ? Str::slug($s['value']) : Str::slug($s['name_en'] ?? $s['name']['en'] ?? 'size');
                    return [
                        'name' => [
                            'en' => $s['name_en'] ?? $s['name']['en'] ?? $val,
                            'ar' => $s['name_ar'] ?? $s['name']['ar'] ?? ($s['name_en'] ?? $val),
                        ],
                        'value' => $val,
                        'price_diff' => isset($s['price_diff']) ? (float) $s['price_diff'] : 0.0,
                    ];
                }, $variants['sizes']));
            }
            if (! empty($variants['configurations']) && is_array($variants['configurations'])) {
                $cleanedVariants['configurations'] = array_values(array_map(function ($cfg) {
                    $val = ! empty($cfg['value']) ? Str::slug($cfg['value']) : Str::slug($cfg['name_en'] ?? $cfg['name']['en'] ?? 'config');
                    return [
                        'name' => [
                            'en' => $cfg['name_en'] ?? $cfg['name']['en'] ?? $val,
                            'ar' => $cfg['name_ar'] ?? $cfg['name']['ar'] ?? ($cfg['name_en'] ?? $val),
                        ],
                        'value' => $val,
                        'price_diff' => isset($cfg['price_diff']) ? (float) $cfg['price_diff'] : 0.0,
                    ];
                }, $variants['configurations']));
            }
            $variants = ! empty($cleanedVariants) ? $cleanedVariants : null;
        }

        // 2. Parse gallery images
        $galleryImages = is_string($galleryImagesInput) ? json_decode($galleryImagesInput, true) : $galleryImagesInput;
        if (! is_array($galleryImages)) {
            $galleryImages = [];
        }

        // If gallery images empty, fallback to single image
        if (empty($galleryImages) && $fallbackImage) {
            $galleryImages[] = [
                'image_path' => $fallbackImage,
                'is_primary' => true,
                'variant_color' => null,
            ];
        }

        if (! empty($galleryImages)) {
            $newPaths = collect($galleryImages)->pluck('image_path')->filter()->values()->all();

            // 1. Delete removed images via model delete so files on disk are cleaned up
            $removedImages = $product->images()->whereNotIn('image_path', $newPaths)->get();
            foreach ($removedImages as $removed) {
                $removed->delete();
            }

            // 2. Clear remaining records from database using query delete so kept files on disk are NOT deleted
            $product->images()->whereIn('image_path', $newPaths)->delete();

            $order = 0;
            $hasPrimary = false;
            foreach ($galleryImages as $item) {
                if (empty($item['image_path'])) {
                    continue;
                }
                $isPrimary = ! empty($item['is_primary']);
                if ($isPrimary) {
                    $hasPrimary = true;
                }

                ProductImage::create([
                    'product_id' => $product->id,
                    'image_path' => $item['image_path'],
                    'variant_color' => ! empty($item['variant_color']) ? $item['variant_color'] : null,
                    'is_primary' => $isPrimary,
                    'order' => $order++,
                ]);
            }

            // Ensure at least one primary image exists
            if (! $hasPrimary) {
                $first = $product->images()->first();
                if ($first) {
                    $first->update(['is_primary' => true]);
                }
            }
        }

        // 3. Ensure any color with an assigned image syncs with ProductImage
        if ($variants && ! empty($variants['colors'])) {
            $changed = false;
            foreach ($variants['colors'] as &$c) {
                if (! empty($c['image'])) {
                    $existing = $product->images()->where('image_path', $c['image'])->first();
                    if ($existing) {
                        if ($existing->variant_color !== $c['value']) {
                            $existing->update(['variant_color' => $c['value']]);
                        }
                    } else {
                        ProductImage::create([
                            'product_id' => $product->id,
                            'image_path' => $c['image'],
                            'variant_color' => $c['value'],
                            'is_primary' => false,
                            'order' => $product->images()->count(),
                        ]);
                    }
                } elseif (! empty($c['value'])) {
                    $assignedImg = $product->images()->where('variant_color', $c['value'])->first();
                    if ($assignedImg) {
                        $c['image'] = $assignedImg->image_path;
                        $changed = true;
                    }
                }
            }
            unset($c);
        }

        // 4. Update product thumbnail and variants
        $primaryImg = $product->images()->where('is_primary', true)->first()
            ?? $product->images()->first();

        $product->update([
            'variants' => $variants,
            'thumbnail' => $primaryImg?->image_path ?? $fallbackImage ?? $product->thumbnail,
        ]);
    }

    public function toggleStatus(Product $product, Request $request): RedirectResponse
    {
        $userStoreIds = $request->user()->stores()->pluck('id')->toArray();

        if (! in_array((int) $product->store_id, $userStoreIds, true)) {
            abort(403);
        }

        // If product was published, vendor can unpublish to draft. Only admin can publish.
        if ($product->status === 'published') {
            $product->update(['status' => 'draft']);

            return redirect()->back()->with('status', 'Product has been unpublished to draft.');
        }

        return redirect()->back()->with('status', 'Product is currently in draft awaiting administrator approval.');
    }

    public function destroy(Product $product, Request $request): RedirectResponse
    {
        $userStoreIds = $request->user()->stores()->pluck('id')->toArray();

        if (! in_array((int) $product->store_id, $userStoreIds, true)) {
            abort(403);
        }

        $prodName = is_array($product->name) ? ($product->name['en'] ?? reset($product->name)) : $product->name;
        $product->delete();

        AdminNotificationService::notifyAllAdmins(
            type: 'product_deleted',
            title: "Product Deleted: {$prodName}",
            message: "Vendor {$request->user()->name} deleted product '{$prodName}'.",
            url: '/admin/products',
            meta: ['product_id' => $product->id, 'vendor_id' => $request->user()->id]
        );

        return redirect()->back()->with('status', 'Product deleted successfully.');
    }

    /**
     * Export all products for the vendor as a downloadable CSV.
     */
    public function exportCsv(Request $request)
    {
        $user = $request->user();
        $storeIds = $user->stores()->pluck('id');

        $products = Product::whereIn('store_id', $storeIds)
            ->with(['store:id,name', 'category:id,name', 'brand:id,name'])
            ->latest()
            ->get();

        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="vendor-products-' . date('Y-m-d') . '.csv"',
            'Pragma' => 'no-cache',
            'Cache-Control' => 'must-revalidate, post-check=0, pre-check=0',
            'Expires' => '0',
        ];

        $callback = function () use ($products) {
            $handle = fopen('php://output', 'w');
            // Write UTF-8 BOM for Excel Arabic / international character compatibility
            fputs($handle, "\xEF\xBB\xBF");

            fputcsv($handle, [
                'ID',
                'Name (English)',
                'Name (Arabic)',
                'SKU',
                'Price ($)',
                'Stock Quantity',
                'Status',
                'Storefront',
                'Category',
                'Brand',
                'Created At',
            ]);

            foreach ($products as $prod) {
                $nameEn = is_array($prod->name) ? ($prod->name['en'] ?? '') : (string) $prod->name;
                $nameAr = is_array($prod->name) ? ($prod->name['ar'] ?? '') : '';
                $storeName = $prod->store ? (is_array($prod->store->name) ? ($prod->store->name['en'] ?? '') : $prod->store->name) : '';
                $catName = $prod->category ? (is_array($prod->category->name) ? ($prod->category->name['en'] ?? '') : $prod->category->name) : '';
                $brandName = $prod->brand ? (is_array($prod->brand->name) ? ($prod->brand->name['en'] ?? '') : $prod->brand->name) : '';

                fputcsv($handle, [
                    $prod->id,
                    $nameEn,
                    $nameAr,
                    $prod->sku,
                    $prod->price,
                    $prod->stock_quantity,
                    $prod->status,
                    $storeName,
                    $catName,
                    $brandName,
                    $prod->created_at->format('Y-m-d H:i:s'),
                ]);
            }

            fclose($handle);
        };

        return response()->streamDownload($callback, 'vendor-products-' . date('Y-m-d') . '.csv', $headers);
    }

    /**
     * Bulk import products from an uploaded CSV file.
     */
    public function importCsv(Request $request): RedirectResponse
    {
        $request->validate([
            'csv_file' => ['required', 'file', 'mimes:csv,txt', 'max:5120'],
            'store_id' => ['nullable', 'integer'],
        ]);

        $user = $request->user();
        $userStores = $user->stores;
        $userStoreIds = $userStores->pluck('id')->toArray();

        $targetStoreId = $request->filled('store_id') && in_array((int) $request->store_id, $userStoreIds, true)
            ? (int) $request->store_id
            : ($userStores->first()?->id);

        $isAr = app()->getLocale() === 'ar';

        if (! $targetStoreId) {
            return back()->with('error', $isAr
                ? 'يجب أن يكون لديك متجر معتمد لاستيراد المنتجات.'
                : 'You must have an approved store to import products.');
        }

        $file = $request->file('csv_file');
        $handle = fopen($file->getRealPath(), 'r');

        if (! $handle) {
            return back()->with('error', $isAr
                ? 'تعذّر قراءة ملف CSV المرفوع.'
                : 'Could not read uploaded CSV file.');
        }

        // Detect BOM or skip header
        $header = fgetcsv($handle, 2000, ',');
        $importedCount = 0;
        $defaultCategory = Category::where('is_active', true)->first();

        while (($row = fgetcsv($handle, 2000, ',')) !== false) {
            // Row format: [ID (optional), Name EN, Name AR (optional), SKU, Price, Stock, Category ID/Name (optional)]
            if (count($row) < 4) {
                continue;
            }

            $nameEn = trim($row[1] ?? $row[0]);
            if (empty($nameEn)) {
                continue;
            }

            $nameAr = ! empty($row[2]) ? trim($row[2]) : $nameEn;
            $sku = ! empty($row[3]) ? trim($row[3]) : 'SKU-' . strtoupper(Str::random(8));
            if (Product::withTrashed()->where('sku', $sku)->exists()) {
                $sku = $sku . '-' . strtoupper(Str::random(4));
            }
            $price = ! empty($row[4]) ? max(0.01, (float) preg_replace('/[^0-9.]/', '', $row[4])) : 10.00;
            $stock = ! empty($row[5]) ? max(0, (int) $row[5]) : 10;

            $slug = Str::slug($nameEn) ?: 'product-' . strtolower(Str::random(6));
            $slugExists = Product::withTrashed()->where('slug', $slug)->exists();
            if ($slugExists) {
                $slug = $slug . '-' . strtolower(Str::random(4));
            }

            $product = Product::create([
                'store_id' => $targetStoreId,
                'category_id' => $defaultCategory?->id,
                'name' => [
                    'en' => $nameEn,
                    'ar' => $nameAr,
                ],
                'description' => [
                    'en' => $nameEn,
                    'ar' => $nameAr,
                ],
                'slug' => $slug,
                'sku' => $sku,
                'price' => $price,
                'stock_quantity' => $stock,
                'status' => 'draft',
                'is_featured' => false,
            ]);

            AdminNotificationService::notifyAllAdmins(
                type: 'product_created',
                title: 'New Product Submitted via CSV',
                message: "Vendor {$user->name} imported product '{$nameEn}' for admin approval.",
                url: "/admin/products/{$product->id}",
                meta: ['product_id' => $product->id, 'store_id' => $targetStoreId]
            );
            $importedCount++;
        }

        fclose($handle);

        return back()->with('status', $isAr
            ? "تم استيراد {$importedCount} منتج بنجاح! وهي الآن قيد مراجعة الإدارة."
            : "Successfully imported {$importedCount} products into your storefront! They are now submitted for admin approval.");
    }
}
