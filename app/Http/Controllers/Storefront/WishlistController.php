<?php

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\Wishlist;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class WishlistController extends Controller
{
    /**
     * Display the wishlist page.
     */
    public function index(Request $request): Response
    {
        $user = $request->user();

        if ($user) {
            $productIds = $user->wishlists()->pluck('product_id')->toArray();
        } else {
            // Guest wishlist from session or query param ids
            $sessionIds = $request->session()->get('guest_wishlist', []);
            $queryIds = $request->query('ids') ? explode(',', (string) $request->query('ids')) : [];
            $productIds = array_values(array_unique(array_filter(array_merge($sessionIds, $queryIds))));
        }

        $wishlistProducts = Product::with([
            'store:id,name,slug,logo,status',
            'category:id,name,slug,icon',
            'brand:id,name,slug',
            'images:id,product_id,image_path,variant_color,is_primary',
        ])
        ->whereIn('id', $productIds)
        ->whereIn('status', ['published', 'active'])
        ->get();

        return Inertia::render('wishlist/index', [
            'wishlistProducts' => $wishlistProducts,
        ]);
    }

    /**
     * Toggle a product in/out of the user's wishlist.
     */
    public function toggle(Request $request, Product $product): JsonResponse|RedirectResponse
    {
        $user = $request->user();

        if ($user) {
            $wishlist = Wishlist::where('user_id', $user->id)
                ->where('product_id', $product->id)
                ->first();

            if ($wishlist) {
                $wishlist->delete();
                $isWishlisted = false;
                $message = 'Product removed from your wishlist.';
            } else {
                Wishlist::create([
                    'user_id' => $user->id,
                    'product_id' => $product->id,
                ]);
                $isWishlisted = true;
                $message = 'Product added to your wishlist.';
            }
        } else {
            // Guest wishlist session
            $list = $request->session()->get('guest_wishlist', []);
            $idx = array_search($product->id, $list);

            if ($idx !== false) {
                unset($list[$idx]);
                $isWishlisted = false;
                $message = 'Product removed from your wishlist.';
            } else {
                $list[] = $product->id;
                $isWishlisted = true;
                $message = 'Product added to your wishlist.';
            }

            $request->session()->put('guest_wishlist', array_values($list));
        }

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'isWishlisted' => $isWishlisted,
                'message' => $message,
                'wishlistIds' => $user
                    ? $user->wishlists()->pluck('product_id')->toArray()
                    : $request->session()->get('guest_wishlist', []),
            ]);
        }

        return back()->with('success', $message);
    }

    /**
     * Remove a product from the wishlist.
     */
    public function destroy(Request $request, Product $product): RedirectResponse
    {
        $user = $request->user();

        if ($user) {
            Wishlist::where('user_id', $user->id)
                ->where('product_id', $product->id)
                ->delete();
        } else {
            $list = $request->session()->get('guest_wishlist', []);
            $list = array_values(array_filter($list, fn ($id) => $id != $product->id));
            $request->session()->put('guest_wishlist', $list);
        }

        return back()->with('success', 'Product removed from wishlist.');
    }

    /**
     * Clear all products from wishlist.
     */
    public function clear(Request $request): RedirectResponse
    {
        $user = $request->user();

        if ($user) {
            Wishlist::where('user_id', $user->id)->delete();
        } else {
            $request->session()->forget('guest_wishlist');
        }

        return back()->with('success', 'Wishlist cleared.');
    }
}
