<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class MediaUploadController extends Controller
{
    /**
     * Upload an image to public storage and return the accessible URL.
     */
    public function upload(Request $request): JsonResponse
    {
        $request->validate([
            'image' => 'required|image|mimes:jpeg,png,jpg,webp,gif,svg|max:5120',
            'folder' => 'nullable|string|in:stores,products,avatars,banners,general',
        ]);

        $folder = $request->input('folder', 'general');
        $path = $request->file('image')->store("uploads/{$folder}", 'public');
        $url = Storage::url($path);

        return response()->json([
            'success' => true,
            'url' => $url,
            'path' => $path,
        ], 201);
    }
}
