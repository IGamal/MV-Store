<?php

namespace App\Http\Controllers\Storefront;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\ProductAnswer;
use App\Models\ProductQuestion;
use App\Notifications\VendorAlertNotification;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class ProductQaController extends Controller
{
    /**
     * Post a question on a product page.
     */
    public function ask(Request $request, Product $product): RedirectResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'question' => ['required', 'string', 'min:5', 'max:1000'],
        ]);

        $question = ProductQuestion::create([
            'product_id' => $product->id,
            'user_id' => $user->id,
            'question' => $validated['question'],
            'is_approved' => true,
        ]);

        // Notify store vendor
        $vendor = $product->store?->user;
        if ($vendor) {
            $productName = is_array($product->name) ? ($product->name['en'] ?? 'Product') : $product->name;
            $vendor->notify(new VendorAlertNotification(
                type: 'new_product_question',
                title: "New question on {$productName}",
                message: "A customer asked: \"{$validated['question']}\"",
                url: "/products/{$product->slug}",
                meta: ['product_id' => $product->id, 'question_id' => $question->id]
            ));
        }

        return back()->with('success', 'Your question has been posted!');
    }

    /**
     * Submit an answer to a product question.
     */
    public function answer(Request $request, ProductQuestion $question): RedirectResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'answer' => ['required', 'string', 'min:3', 'max:1500'],
        ]);

        $product = $question->product;
        $isVendor = $product && $product->store && $product->store->user_id === $user->id;
        $isAdmin = $user->role === 'admin';

        ProductAnswer::create([
            'product_question_id' => $question->id,
            'user_id' => $user->id,
            'answer' => $validated['answer'],
            'is_vendor_answer' => $isVendor || $isAdmin,
            'is_approved' => true,
        ]);

        return back()->with('success', 'Your answer has been submitted.');
    }
}
