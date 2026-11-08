<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Brand;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class AdminBrandController extends Controller
{
    public function index(): Response
    {
        $brands = Brand::withCount('products')
            ->latest()
            ->get();

        return Inertia::render('admin/brands/index', [
            'brands' => $brands,
        ]);
    }

    public function show(Brand $brand): Response
    {
        $products = $brand->products()
            ->with([
                'store:id,name,slug,logo',
                'category:id,name',
            ])
            ->latest()
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('admin/brands/show', [
            'brand' => $brand,
            'products' => $products,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name_en' => 'required|string|max:255',
            'name_ar' => 'required|string|max:255',
            'slug' => 'nullable|string|max:255|unique:brands,slug',
            'website' => 'nullable|url|max:255',
            'is_featured' => 'boolean',
            'is_active' => 'boolean',
        ]);

        $slug = ! empty($validated['slug'])
            ? Str::slug($validated['slug'])
            : Str::slug($validated['name_en']);

        $originalSlug = $slug;
        $count = 1;
        while (Brand::where('slug', $slug)->exists()) {
            $slug = "{$originalSlug}-{$count}";
            $count++;
        }

        Brand::create([
            'name' => [
                'en' => $validated['name_en'],
                'ar' => $validated['name_ar'],
            ],
            'slug' => $slug,
            'website' => $validated['website'] ?? null,
            'is_featured' => $request->boolean('is_featured', false),
            'is_active' => $request->boolean('is_active', true),
        ]);

        return redirect()->back()->with('status', 'Brand created successfully.');
    }

    public function update(Request $request, Brand $brand): RedirectResponse
    {
        $validated = $request->validate([
            'name_en' => 'required|string|max:255',
            'name_ar' => 'required|string|max:255',
            'slug' => 'nullable|string|max:255|unique:brands,slug,'.$brand->id,
            'website' => 'nullable|url|max:255',
            'is_featured' => 'boolean',
            'is_active' => 'boolean',
        ]);

        $slug = ! empty($validated['slug'])
            ? Str::slug($validated['slug'])
            : $brand->slug;

        $brand->update([
            'name' => [
                'en' => $validated['name_en'],
                'ar' => $validated['name_ar'],
            ],
            'slug' => $slug,
            'website' => $validated['website'] ?? null,
            'is_featured' => $request->boolean('is_featured', false),
            'is_active' => $request->boolean('is_active', true),
        ]);

        return redirect()->back()->with('status', 'Brand updated successfully.');
    }

    public function toggleStatus(Brand $brand): RedirectResponse
    {
        $brand->update([
            'is_active' => ! $brand->is_active,
        ]);

        $statusLabel = $brand->is_active ? 'Published' : 'Draft';

        return redirect()->back()->with('status', "Brand is now {$statusLabel}.");
    }

    public function destroy(Brand $brand): RedirectResponse
    {
        $brand->delete();

        return redirect()->back()->with('status', 'Brand deleted successfully.');
    }
}
