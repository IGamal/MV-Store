<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Banner;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminBannerController extends Controller
{
    /**
     * Display a listing of promotional banners.
     */
    public function index(): Response
    {
        $banners = Banner::orderBy('order')->latest()->get();

        return Inertia::render('admin/banners/index', [
            'banners' => $banners,
        ]);
    }

    /**
     * Store a newly created banner.
     */
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'title_en' => ['required', 'string', 'max:255'],
            'title_ar' => ['required', 'string', 'max:255'],
            'subtitle_en' => ['nullable', 'string', 'max:255'],
            'subtitle_ar' => ['nullable', 'string', 'max:255'],
            'image' => ['required', 'string'],
            'link' => ['nullable', 'string', 'max:500'],
            'position' => ['required', 'string', 'in:hero,promo_strip,sidebar'],
            'order' => ['nullable', 'integer'],
        ]);

        $banner = Banner::create([
            'title' => [
                'en' => $validated['title_en'],
                'ar' => $validated['title_ar'],
            ],
            'subtitle' => [
                'en' => $validated['subtitle_en'] ?? '',
                'ar' => $validated['subtitle_ar'] ?? '',
            ],
            'image' => $validated['image'],
            'link' => $validated['link'] ?? null,
            'position' => $validated['position'],
            'order' => $validated['order'] ?? 0,
            'is_active' => true,
        ]);

        AuditLog::log('Created Banner', 'Banner', $banner->id, ['title' => $validated['title_en']]);

        return back()->with('success', 'Banner created successfully.');
    }

    /**
     * Toggle banner active status.
     */
    public function toggleStatus(Banner $banner): RedirectResponse
    {
        $banner->update(['is_active' => !$banner->is_active]);

        AuditLog::log('Toggled Banner Status', 'Banner', $banner->id, ['is_active' => $banner->is_active]);

        return back()->with('success', 'Banner status updated.');
    }

    /**
     * Delete a banner.
     */
    public function destroy(Banner $banner): RedirectResponse
    {
        $banner->delete();

        AuditLog::log('Deleted Banner', 'Banner', $banner->id);

        return back()->with('success', 'Banner deleted successfully.');
    }
}
