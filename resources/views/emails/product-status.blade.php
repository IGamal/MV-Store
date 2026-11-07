<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Product Status Update - MV-Store</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            background-color: #f8fafc;
            margin: 0;
            padding: 24px;
            color: #1e293b;
        }
        .container {
            max-width: 620px;
            margin: 0 auto;
            background: #ffffff;
            border-radius: 16px;
            overflow: hidden;
            box-shadow: 0 4px 12px rgba(0,0,0,0.06);
            border: 1px solid #e2e8f0;
        }
        .header {
            padding: 32px 28px;
            color: #ffffff;
            text-align: center;
        }
        .header.published {
            background: linear-gradient(135deg, #10b981 0%, #059669 100%);
        }
        .header.declined {
            background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
        }
        .header h1 {
            margin: 0 0 6px 0;
            font-size: 22px;
            font-weight: 800;
            letter-spacing: -0.5px;
        }
        .header p {
            margin: 0;
            font-size: 13px;
            opacity: 0.95;
        }
        .content {
            padding: 28px;
        }
        .status-pill {
            display: inline-block;
            padding: 6px 16px;
            border-radius: 9999px;
            font-size: 12px;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-bottom: 20px;
        }
        .status-pill.published {
            background-color: #ecfdf5;
            color: #047857;
            border: 1px solid #a7f3d0;
        }
        .status-pill.declined {
            background-color: #fef2f2;
            color: #b91c1c;
            border: 1px solid #fecaca;
        }
        .info-card {
            background-color: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            padding: 18px 20px;
            margin-bottom: 24px;
        }
        .info-row {
            display: flex;
            justify-content: space-between;
            padding: 6px 0;
            font-size: 13px;
            border-bottom: 1px dashed #e2e8f0;
        }
        .info-row:last-child {
            border-bottom: none;
            padding-bottom: 0;
        }
        .info-label {
            color: #64748b;
            font-weight: 600;
        }
        .info-value {
            color: #0f172a;
            font-weight: 700;
            text-align: right;
        }
        .reason-box {
            background-color: #fff1f2;
            border: 1px solid #ffe4e6;
            border-left: 4px solid #f43f5e;
            border-radius: 8px;
            padding: 14px 16px;
            margin-bottom: 24px;
            font-size: 13px;
            line-height: 1.5;
            color: #881337;
        }
        .btn-wrapper {
            text-align: center;
            margin: 32px 0 16px 0;
        }
        .btn {
            display: inline-block;
            background: #4f46e5;
            color: #ffffff !important;
            padding: 12px 28px;
            border-radius: 9999px;
            font-size: 13px;
            font-weight: 700;
            text-decoration: none;
            box-shadow: 0 2px 6px rgba(79, 70, 229, 0.35);
        }
        .btn.published {
            background: #059669;
            box-shadow: 0 2px 6px rgba(5, 150, 105, 0.35);
        }
        .footer {
            background-color: #f8fafc;
            padding: 20px 28px;
            text-align: center;
            font-size: 11px;
            color: #94a3b8;
            border-top: 1px solid #e2e8f0;
        }
    </style>
</head>
<body>
    @php
        $vendorName = $product->store?->user?->name ?? 'Vendor';
        $storeName = is_array($product->store?->name)
            ? ($product->store->name['en'] ?? reset($product->store->name))
            : (string) ($product->store?->name ?? 'Your Store');
        $productNameEn = is_array($product->name) ? ($product->name['en'] ?? '') : (string) $product->name;
        $productNameAr = is_array($product->name) ? ($product->name['ar'] ?? '') : '';
        $categoryName = is_array($product->category?->name)
            ? ($product->category->name['en'] ?? reset($product->category->name))
            : (string) ($product->category?->name ?? 'General');
        $brandName = is_array($product->brand?->name)
            ? ($product->brand->name['en'] ?? reset($product->brand->name))
            : (string) ($product->brand?->name ?? 'None');
    @endphp

    <div class="container">
        <div class="header {{ $status === 'published' ? 'published' : 'declined' }}">
            @if ($status === 'published')
                <h1>Product Approved & Published! 🎉</h1>
                <p>Your product has been approved by admin moderation and is now live on MV-Store</p>
            @else
                <h1>Product Submission Declined</h1>
                <p>Your product submission was reviewed and was not approved by administration</p>
            @endif
        </div>

        <div class="content">
            <div style="text-align: center;">
                <span class="status-pill {{ $status === 'published' ? 'published' : 'declined' }}">
                    @if ($status === 'published')
                        ✓ Approved / Live
                    @else
                        ✕ Declined
                    @endif
                </span>
            </div>

            <p style="font-size: 14px; line-height: 1.6; margin: 0 0 20px 0;">
                Hello <strong>{{ $vendorName }}</strong>,<br>
                @if ($status === 'published')
                    We are pleased to inform you that your product <strong>{{ $productNameEn }}</strong> for store <strong>{{ $storeName }}</strong> has been accepted by our moderation team and is now available to customers on the storefront.
                @else
                    Your product submission <strong>{{ $productNameEn }}</strong> for store <strong>{{ $storeName }}</strong> has been declined by our moderation team. You can review the details below, make the necessary corrections in your vendor console, and re-submit it for approval.
                @endif
            </p>

            @if ($reason)
                <div class="reason-box">
                    <strong>Admin Note / Reason:</strong><br>
                    {{ $reason }}
                </div>
            @endif

            <div class="info-card">
                <div class="info-row">
                    <span class="info-label">Product Name (EN):</span>
                    <span class="info-value">{{ $productNameEn }}</span>
                </div>
                @if ($productNameAr)
                    <div class="info-row">
                        <span class="info-label">Product Name (AR):</span>
                        <span class="info-value">{{ $productNameAr }}</span>
                    </div>
                @endif
                <div class="info-row">
                    <span class="info-label">Store:</span>
                    <span class="info-value">{{ $storeName }}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">SKU:</span>
                    <span class="info-value">{{ $product->sku }}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">Price:</span>
                    <span class="info-value">${{ number_format((float) $product->price, 2) }}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">Stock Quantity:</span>
                    <span class="info-value">{{ $product->stock_quantity }} units</span>
                </div>
                <div class="info-row">
                    <span class="info-label">Category:</span>
                    <span class="info-value">{{ $categoryName }}</span>
                </div>
                @if ($product->brand)
                    <div class="info-row">
                        <span class="info-label">Brand:</span>
                        <span class="info-value">{{ $brandName }}</span>
                    </div>
                @endif
                <div class="info-row">
                    <span class="info-label">Submission Date:</span>
                    <span class="info-value">{{ $product->created_at ? $product->created_at->format('M d, Y h:i A') : 'N/A' }}</span>
                </div>
            </div>

            <div class="btn-wrapper">
                @if ($status === 'published')
                    <a href="{{ config('app.url') }}/products/{{ $product->slug }}" class="btn published">View on Storefront</a>
                @else
                    <a href="{{ config('app.url') }}/vendor/products" class="btn">Manage in Vendor Console</a>
                @endif
            </div>
        </div>

        <div class="footer">
            &copy; {{ date('Y') }} MV-Store Multi-Vendor E-Commerce. All rights reserved.<br>
            Protected by Vendor Guarantee & Quality Assurance Policies.
        </div>
    </div>
</body>
</html>
