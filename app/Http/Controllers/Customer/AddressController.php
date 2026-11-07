<?php

namespace App\Http\Controllers\Customer;

use App\Http\Controllers\Controller;
use App\Models\UserAddress;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AddressController extends Controller
{
    /**
     * Display a listing of customer saved addresses.
     */
    public function index(Request $request): Response
    {
        $addresses = UserAddress::where('user_id', $request->user()->id)
            ->orderByDesc('is_default')
            ->latest()
            ->get();

        return Inertia::render('customer/addresses/index', [
            'addresses' => $addresses,
        ]);
    }

    /**
     * Store a newly created address.
     */
    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'type' => ['required', 'in:shipping,billing'],
            'full_name' => ['required', 'string', 'max:150'],
            'phone' => ['required', 'string', 'max:30'],
            'country' => ['required', 'string', 'max:100'],
            'city' => ['required', 'string', 'max:100'],
            'district' => ['nullable', 'string', 'max:100'],
            'street_address' => ['required', 'string', 'max:500'],
            'postal_code' => ['nullable', 'string', 'max:20'],
            'is_default' => ['boolean'],
        ]);

        $userId = $request->user()->id;
        $existingCount = UserAddress::where('user_id', $userId)->count();

        // If this is user's first address, make it default automatically
        $isDefault = $existingCount === 0 || $request->boolean('is_default');

        if ($isDefault) {
            UserAddress::where('user_id', $userId)->update(['is_default' => false]);
        }

        UserAddress::create([
            'user_id' => $userId,
            'type' => $validated['type'],
            'full_name' => $validated['full_name'],
            'phone' => $validated['phone'],
            'country' => $validated['country'],
            'city' => $validated['city'],
            'district' => $validated['district'] ?? null,
            'street_address' => $validated['street_address'],
            'postal_code' => $validated['postal_code'] ?? null,
            'is_default' => $isDefault,
        ]);

        return redirect()->route('addresses.index')->with('success', 'Address added successfully.');
    }

    /**
     * Update the specified address.
     */
    public function update(Request $request, UserAddress $address): RedirectResponse
    {
        // Authorize that address belongs to user
        abort_unless($address->user_id === $request->user()->id, 403);

        $validated = $request->validate([
            'type' => ['required', 'in:shipping,billing'],
            'full_name' => ['required', 'string', 'max:150'],
            'phone' => ['required', 'string', 'max:30'],
            'country' => ['required', 'string', 'max:100'],
            'city' => ['required', 'string', 'max:100'],
            'district' => ['nullable', 'string', 'max:100'],
            'street_address' => ['required', 'string', 'max:500'],
            'postal_code' => ['nullable', 'string', 'max:20'],
            'is_default' => ['boolean'],
        ]);

        $userId = $request->user()->id;
        $isDefault = $request->boolean('is_default');

        if ($isDefault) {
            UserAddress::where('user_id', $userId)
                ->where('id', '!=', $address->id)
                ->update(['is_default' => false]);
        }

        $address->update([
            'type' => $validated['type'],
            'full_name' => $validated['full_name'],
            'phone' => $validated['phone'],
            'country' => $validated['country'],
            'city' => $validated['city'],
            'district' => $validated['district'] ?? null,
            'street_address' => $validated['street_address'],
            'postal_code' => $validated['postal_code'] ?? null,
            'is_default' => $isDefault ? true : $address->is_default,
        ]);

        return redirect()->route('addresses.index')->with('success', 'Address updated successfully.');
    }

    /**
     * Mark the address as default.
     */
    public function setDefault(Request $request, UserAddress $address): RedirectResponse
    {
        abort_unless($address->user_id === $request->user()->id, 403);

        $userId = $request->user()->id;
        UserAddress::where('user_id', $userId)->update(['is_default' => false]);
        $address->update(['is_default' => true]);

        return redirect()->route('addresses.index')->with('success', 'Default address updated.');
    }

    /**
     * Delete an address.
     */
    public function destroy(Request $request, UserAddress $address): RedirectResponse
    {
        abort_unless($address->user_id === $request->user()->id, 403);

        $wasDefault = $address->is_default;
        $userId = $request->user()->id;
        $address->delete();

        // If the default was deleted, assign default to another address if available
        if ($wasDefault) {
            $next = UserAddress::where('user_id', $userId)->first();
            if ($next) {
                $next->update(['is_default' => true]);
            }
        }

        return redirect()->route('addresses.index')->with('success', 'Address deleted successfully.');
    }
}
