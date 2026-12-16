<?php

namespace App\Traits;

use App\Services\ImageCleanupService;

trait CleansUpOldImages
{
    /**
     * Stored paths scheduled for deletion after successful update.
     */
    protected array $pendingOldImagesToDelete = [];

    /**
     * Boot the trait on the model.
     */
    public static function bootCleansUpOldImages(): void
    {
        // When updating, record old image paths for any dirty image attributes
        static::updating(function ($model) {
            $model->recordOldImagesForCleanup();
        });

        // After successful update, delete recorded old images
        static::updated(function ($model) {
            $model->cleanupRecordedOldImages();
        });

        // When model is deleted (both normal delete and SoftDeletes)
        static::deleted(function ($model) {
            $model->cleanupAllImages();
        });

        // When model is force-deleted (if model uses SoftDeletes)
        if (method_exists(static::class, 'forceDeleted')) {
            static::forceDeleted(function ($model) {
                $model->cleanupAllImages();
            });
        }
    }

    /**
     * Record old values for any dirty image attributes before update.
     */
    public function recordOldImagesForCleanup(): void
    {
        $this->pendingOldImagesToDelete = [];

        foreach ($this->getImageAttributes() as $attribute) {
            if ($this->isDirty($attribute)) {
                $original = $this->getRawOriginal($attribute);
                $current = $this->getAttribute($attribute);

                $oldPaths = ImageCleanupService::extractPaths($original);
                $newPaths = ImageCleanupService::extractPaths($current);

                // Any path present in old but missing in new should be deleted
                $removed = array_diff($oldPaths, $newPaths);

                foreach ($removed as $path) {
                    if ($this->shouldDeleteOldImage($attribute, $path)) {
                        $this->pendingOldImagesToDelete[] = $path;
                    }
                }
            }
        }
    }

    /**
     * Delete the old images that were recorded during updating.
     */
    public function cleanupRecordedOldImages(): void
    {
        if (! empty($this->pendingOldImagesToDelete)) {
            foreach ($this->pendingOldImagesToDelete as $oldPath) {
                ImageCleanupService::delete($oldPath);
            }
            $this->pendingOldImagesToDelete = [];
        }
    }

    /**
     * Hook to decide whether a specific old image path should be deleted.
     * Can be overridden by individual models (e.g. Product checking if thumbnail is in gallery).
     */
    public function shouldDeleteOldImage(string $attribute, mixed $oldValue): bool
    {
        return true;
    }

    /**
     * Get image attribute names for this model.
     */
    public function getImageAttributes(): array
    {
        if (property_exists($this, 'imageAttributes') && is_array($this->imageAttributes)) {
            return $this->imageAttributes;
        }

        // Smart defaults: detect common image attribute names
        $candidates = ['image', 'image_path', 'thumbnail', 'logo', 'banner', 'avatar', 'photo', 'cover'];

        return array_values(array_filter($candidates, function ($attr) {
            return $this->isFillable($attr) || array_key_exists($attr, $this->attributes);
        }));
    }

    /**
     * Delete all images associated with this model on delete.
     */
    public function cleanupAllImages(): void
    {
        foreach ($this->getImageAttributes() as $attribute) {
            $value = $this->getAttribute($attribute) ?: $this->getRawOriginal($attribute);
            $paths = ImageCleanupService::extractPaths($value);

            foreach ($paths as $path) {
                ImageCleanupService::delete($path);
            }
        }
    }
}
