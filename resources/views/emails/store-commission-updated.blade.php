<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Platform Commission Update - MV-Store</title>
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
            background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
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
            background-color: #eef2ff;
            color: #4338ca;
            border: 1px solid #c7d2fe;
        }
        .rate-comparison {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 16px;
            margin: 20px 0 24px 0;
            padding: 16px;
            background-color: #f8fafc;
            border-radius: 12px;
            border: 1px solid #e2e8f0;
        }
        .rate-box {
            text-align: center;
            flex: 1;
        }
        .rate-label {
            font-size: 11px;
            font-weight: 700;
            text-transform: uppercase;
            color: #64748b;
            letter-spacing: 0.5px;
            margin-bottom: 4px;
        }
        .rate-value-old {
            font-size: 22px;
            font-weight: 800;
            color: #94a3b8;
            text-decoration: line-through;
        }
        .rate-value-new {
            font-size: 26px;
            font-weight: 800;
            color: #4f46e5;
        }
        .rate-arrow {
            font-size: 20px;
            color: #64748b;
            font-weight: bold;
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
            padding: 8px 0;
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
            background-color: #f0fdf4;
            border: 1px solid #dcfce7;
            border-left: 4px solid #16a34a;
            border-radius: 8px;
            padding: 14px 16px;
            margin-bottom: 24px;
            font-size: 13px;
            line-height: 1.5;
            color: #14532d;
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
        $vendorName = $store->user?->name ?? 'Vendor';
        $storeName = is_array($store->name)
            ? ($store->name['en'] ?? reset($store->name))
            : (string) ($store->name ?? 'Your Store');
    @endphp

    <div class="container">
        <div class="header">
            <h1>Platform Commission Updated</h1>
            <p>Administrative update to your storefront per-order platform fee rate</p>
        </div>

        <div class="content">
            <div style="text-align: center;">
                <span class="status-pill">
                    Commission Rate Adjusted
                </span>
            </div>

            <p style="font-size: 14px; line-height: 1.6; margin: 0 0 16px 0;">
                Hello <strong>{{ $vendorName }}</strong>,<br>
                This is an official notice that the administration of <strong>MV-Store</strong> has updated the platform commission rate for your storefront <strong>{{ $storeName }}</strong>.
            </p>

            <!-- Rate Comparison Display -->
            <div class="rate-comparison">
                <div class="rate-box">
                    <div class="rate-label">Previous Rate</div>
                    <div class="rate-value-old">{{ number_format($oldCommissionRate, 2) }}%</div>
                </div>
                <div class="rate-arrow">➔</div>
                <div class="rate-box">
                    <div class="rate-label">New Rate</div>
                    <div class="rate-value-new">{{ number_format($newCommissionRate, 2) }}%</div>
                </div>
            </div>

            @if ($note)
                <div class="reason-box">
                    <strong>Admin Note / Adjustment Reason:</strong><br>
                    {{ $note }}
                </div>
            @endif

            <div class="info-card">
                <div class="info-row">
                    <span class="info-label">Storefront:</span>
                    <span class="info-value">{{ $storeName }}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">Store Slug:</span>
                    <span class="info-value">{{ $store->slug }}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">New Commission Rate:</span>
                    <span class="info-value">{{ number_format($newCommissionRate, 2) }}%</span>
                </div>
                <div class="info-row">
                    <span class="info-label">Effective Date:</span>
                    <span class="info-value">{{ now()->format('M d, Y h:i A') }}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">Modified By:</span>
                    <span class="info-value">{{ $changedBy ?? 'MV-Store Administration' }}</span>
                </div>
            </div>

            <p style="font-size: 13px; line-height: 1.5; color: #64748b; margin: 0 0 20px 0;">
                This rate applies to new completed orders placed under your storefront. You can review your store settings, balance, and payout ledger at any time in your vendor console.
            </p>

            <div class="btn-wrapper">
                <a href="{{ config('app.url') }}/vendor/store" class="btn">View Store in Vendor Console</a>
            </div>
        </div>

        <div class="footer">
            &copy; {{ date('Y') }} MV-Store Multi-Vendor E-Commerce Platform.<br>
            All rights reserved. Logged in administrative governance audit trail.
        </div>
    </div>
</body>
</html>
