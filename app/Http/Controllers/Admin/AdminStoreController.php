<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Store;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AdminStoreController extends Controller
{
    public function index(): Response
    {
        $stores = Store::with('user:id,name,email,phone')
            ->withCount('products')
            ->latest()
            ->get();

        return Inertia::render('admin/stores/index', [
            'stores' => $stores,
        ]);
    }

    public function updateStatus(Request $request, Store $store): RedirectResponse
    {
        $validated = $request->validate([
            'status' => 'required|in:approved,suspended,blocked,rejected,pending',
        ]);

        $store->update([
            'status' => $validated['status'],
        ]);

        $statusMessages = [
            'approved' => 'Store approved successfully.',
            'suspended' => 'Store suspended successfully.',
            'blocked' => 'Store blocked successfully.',
            'rejected' => 'Store application rejected.',
            'pending' => 'Store returned to pending review.',
        ];

        return redirect()->back()->with('status', $statusMessages[$validated['status']]);
    }
}
