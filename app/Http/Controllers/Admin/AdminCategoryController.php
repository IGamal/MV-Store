<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class AdminCategoryController extends Controller
{
    public function index(): Response
    {
        $categories = Category::with('parent:id,name')
            ->withCount('products')
            ->latest()
            ->get();

        $parentCategories = Category::whereNull('parent_id')
            ->get(['id', 'name']);

        return Inertia::render('admin/categories/index', [
            'categories' => $categories,
            'parentCategories' => $parentCategories,
        ]);
    }

    public function show(Category $category): Response
    {
        $category->load('parent:id,name');

        $products = $category->products()
            ->with([
                'store:id,name,slug,logo',
                'brand:id,name',
            ])
            ->latest()
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('admin/categories/show', [
            'category' => $category,
            'products' => $products,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name_en' => 'required|string|max:255',
            'name_ar' => 'required|string|max:255',
            'description_en' => 'nullable|string',
            'description_ar' => 'nullable|string',
            'slug' => 'nullable|string|max:255|unique:categories,slug',
            'parent_id' => 'nullable|exists:categories,id',
            'icon' => 'nullable|string|max:100',
            'order' => 'nullable|integer',
            'is_active' => 'boolean',
            'commission_rate' => 'nullable|numeric|min:0|max:100',
        ]);

        $slug = ! empty($validated['slug'])
            ? Str::slug($validated['slug'])
            : Str::slug($validated['name_en']);

        // Ensure slug uniqueness
        $originalSlug = $slug;
        $count = 1;
        while (Category::where('slug', $slug)->exists()) {
            $slug = "{$originalSlug}-{$count}";
            $count++;
        }

        Category::create([
            'parent_id' => $validated['parent_id'] ?? null,
            'name' => [
                'en' => $validated['name_en'],
                'ar' => $validated['name_ar'],
            ],
            'slug' => $slug,
            'description' => [
                'en' => $validated['description_en'] ?? '',
                'ar' => $validated['description_ar'] ?? '',
            ],
            'icon' => $validated['icon'] ?? 'Folder',
            'order' => $validated['order'] ?? 0,
            'is_active' => $request->boolean('is_active', true),
            'commission_rate' => isset($validated['commission_rate']) && $validated['commission_rate'] !== '' ? (float) $validated['commission_rate'] : null,
        ]);

        return redirect()->back()->with('status', 'Category created successfully.');
    }

    public function update(Request $request, Category $category): RedirectResponse
    {
        $isAr = app()->getLocale() === 'ar';
        $validated = $request->validate([
            'name_en' => 'required|string|max:255',
            'name_ar' => 'required|string|max:255',
            'description_en' => 'nullable|string',
            'description_ar' => 'nullable|string',
            'slug' => 'nullable|string|max:255|unique:categories,slug,'.$category->id,
            'parent_id' => 'nullable|exists:categories,id',
            'icon' => 'nullable|string|max:100',
            'order' => 'nullable|integer',
            'is_active' => 'boolean',
            'commission_rate' => 'nullable|numeric|min:0|max:100',
        ]);

        if (! empty($validated['parent_id']) && (int) $validated['parent_id'] === (int) $category->id) {
            return redirect()->back()->withErrors([
                'parent_id' => $isAr ? 'لا يمكن تعيين الفئة كأب لنفسها.' : 'A category cannot be its own parent.',
            ]);
        }

        $slug = ! empty($validated['slug'])
            ? Str::slug($validated['slug'])
            : $category->slug;

        $category->update([
            'parent_id' => $validated['parent_id'] ?? null,
            'name' => [
                'en' => $validated['name_en'],
                'ar' => $validated['name_ar'],
            ],
            'slug' => $slug,
            'description' => [
                'en' => $validated['description_en'] ?? '',
                'ar' => $validated['description_ar'] ?? '',
            ],
            'icon' => $validated['icon'] ?? $category->icon,
            'order' => $validated['order'] ?? $category->order,
            'is_active' => $request->boolean('is_active', true),
            'commission_rate' => array_key_exists('commission_rate', $validated) && $validated['commission_rate'] !== null && $validated['commission_rate'] !== '' ? (float) $validated['commission_rate'] : null,
        ]);

        return redirect()->back()->with('status', 'Category updated successfully.');
    }

    public function toggleStatus(Category $category): RedirectResponse
    {
        $category->update([
            'is_active' => ! $category->is_active,
        ]);

        $statusLabel = $category->is_active ? 'Published' : 'Draft';

        return redirect()->back()->with('status', "Category is now {$statusLabel}.");
    }

    public function destroy(Category $category): RedirectResponse
    {
        $category->delete();

        return redirect()->back()->with('status', 'Category deleted successfully.');
    }
}
