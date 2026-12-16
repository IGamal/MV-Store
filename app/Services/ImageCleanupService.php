<?php

namespace App\Services;

use Illuminate\Support\Facades\Storage;

class ImageCleanupService
{
    /**
     * Delete a stored image or file from disk given its URL, storage URL, or disk-relative path.
     */
    public static function delete(?string $path, string $disk = 'public'): bool
    {
        if (empty($path) || ! is_string($path)) {
            return false;
        }

        $relativePath = self::toRelativePath($path, $disk);
        if (! $relativePath) {
            return false;
        }

        $storageDisk = Storage::disk($disk);

        if ($storageDisk->exists($relativePath)) {
            return $storageDisk->delete($relativePath);
        }

        // Fallback: check default storage disk if different
        if ($disk !== 'default' && Storage::exists($relativePath)) {
            return Storage::delete($relativePath);
        }

        return false;
    }

    /**
     * Delete multiple stored images or files.
     */
    public static function deleteMultiple(array $paths, string $disk = 'public'): void
    {
        foreach ($paths as $path) {
            if (is_string($path)) {
                self::delete($path, $disk);
            }
        }
    }

    /**
     * Extract disk-relative path from a URL, storage URL, or file path.
     * Returns null if the path is an external URL not managed by this storage disk,
     * or if it points to a static app asset (e.g. /images/).
     */
    public static function toRelativePath(?string $path, string $disk = 'public'): ?string
    {
        if (empty($path) || ! is_string($path)) {
            return null;
        }

        $trimmed = trim($path);

        // Check if it's a full URL with scheme
        if (preg_match('#^https?://#i', $trimmed)) {
            $parsed = parse_url($trimmed);
            $urlPath = $parsed['path'] ?? '';

            // Check if this URL contains /storage/
            if (preg_match('#/storage/(.+)$#i', $urlPath, $matches)) {
                return ltrim($matches[1], '/');
            }

            // Check if it matches the configured public disk URL
            $diskUrl = config("filesystems.disks.{$disk}.url");
            if ($diskUrl) {
                $diskParsed = parse_url($diskUrl);
                $diskPath = $diskParsed['path'] ?? '/storage';
                if (preg_match('#' . preg_quote(rtrim($diskPath, '/'), '#') . '/(.+)$#i', $urlPath, $matches)) {
                    return ltrim($matches[1], '/');
                }
            }

            // It's an external URL (e.g. Unsplash, placeholder, CDN) -> do not delete!
            return null;
        }

        // Relative paths or root paths
        $clean = ltrim($trimmed, '/');

        // Check for 'storage/' prefix (e.g. /storage/uploads/...)
        if (str_starts_with($clean, 'storage/')) {
            return substr($clean, 8); // remove 'storage/'
        }

        // Check for 'public/' prefix (e.g. public/uploads/...)
        if (str_starts_with($clean, 'public/')) {
            return substr($clean, 7); // remove 'public/'
        }

        // Do not touch files in static public app directories like /images/, /build/, /assets/
        if (str_starts_with($clean, 'images/') || str_starts_with($clean, 'build/') || str_starts_with($clean, 'assets/')) {
            if (Storage::disk($disk)->exists($clean)) {
                return $clean;
            }
            return null;
        }

        return $clean;
    }

    /**
     * Extract all image/file paths from an attribute value (string, array of strings, or array of objects).
     */
    public static function extractPaths(mixed $value): array
    {
        if (empty($value)) {
            return [];
        }

        if (is_string($value)) {
            $trimmed = trim($value);
            if ($trimmed !== '' && ($trimmed[0] === '[' || $trimmed[0] === '{')) {
                $decoded = json_decode($trimmed, true);
                if (json_last_error() === JSON_ERROR_NONE && is_array($decoded)) {
                    $value = $decoded;
                } else {
                    return [$value];
                }
            } else {
                return [$value];
            }
        }

        if (is_array($value)) {
            $paths = [];
            foreach ($value as $item) {
                if (is_string($item)) {
                    $paths[] = $item;
                } elseif (is_array($item)) {
                    if (isset($item['url']) && is_string($item['url'])) {
                        $paths[] = $item['url'];
                    } elseif (isset($item['path']) && is_string($item['path'])) {
                        $paths[] = $item['path'];
                    } elseif (isset($item['image']) && is_string($item['image'])) {
                        $paths[] = $item['image'];
                    } elseif (isset($item['image_path']) && is_string($item['image_path'])) {
                        $paths[] = $item['image_path'];
                    }
                }
            }
            return array_values(array_filter($paths));
        }

        return [];
    }
}
