<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Return Request #{{ $returnRequest->return_number }} Received</title>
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
            background: linear-gradient(135deg, #0ea5e9 0%, #0284c7 100%);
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
            background-color: #f0f9ff;
            color: #0369a1;
            border: 1px solid #bae6fd;
        }
        .greeting {
            font-size: 16px;
            font-weight: 700;
            margin-bottom: 12px;
            color: #0f172a;
        }
        .message {
            font-size: 14px;
            line-height: 1.6;
            color: #475569;
            margin-bottom: 24px;
        }
        .card {
            background-color: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            padding: 16px 20px;
            margin-bottom: 24px;
        }
        .card-row {
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 13px;
            padding: 6px 0;
            border-bottom: 1px solid #edf2f7;
        }
        .card-row:last-child {
            border-bottom: none;
            padding-bottom: 0;
        }
        .card-label {
            color: #64748b;
            font-weight: 500;
        }
        .card-value {
            font-weight: 700;
            color: #0f172a;
        }
        .items-title {
            font-size: 14px;
            font-weight: 700;
            color: #0f172a;
            margin-bottom: 12px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }
        .item-row {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 12px 0;
            border-bottom: 1px solid #f1f5f9;
            font-size: 13px;
        }
        .item-row:last-child {
            border-bottom: none;
        }
        .item-name {
            font-weight: 600;
            color: #1e293b;
        }
        .item-meta {
            font-size: 11px;
            color: #64748b;
            margin-top: 2px;
        }
        .action-button {
            display: block;
            width: fit-content;
            margin: 28px auto 8px auto;
            background-color: #0284c7;
            color: #ffffff !important;
            text-decoration: none;
            font-weight: 700;
            font-size: 14px;
            padding: 12px 28px;
            border-radius: 10px;
            text-align: center;
        }
        .footer {
            background-color: #f1f5f9;
            padding: 20px;
            text-align: center;
            font-size: 12px;
            color: #64748b;
            border-top: 1px solid #e2e8f0;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Return Request Submitted</h1>
            <p>Return #{{ $returnRequest->return_number }}</p>
        </div>

        <div class="content">
            <span class="status-pill">Pending Merchant Review</span>

            <div class="greeting">
                Hello {{ $returnRequest->user->name ?? 'Valued Customer' }},
            </div>

            <div class="message">
                We have received your return request for Order <strong>#{{ $returnRequest->order->order_number ?? '' }}</strong>.
                The merchant is currently reviewing your request and will provide authorization instructions shortly.
            </div>

            <div class="card">
                <div class="card-row">
                    <span class="card-label">Return Reference</span>
                    <span class="card-value">#{{ $returnRequest->return_number }}</span>
                </div>
                <div class="card-row">
                    <span class="card-label">Original Order</span>
                    <span class="card-value">#{{ $returnRequest->order->order_number ?? '—' }}</span>
                </div>
                <div class="card-row">
                    <span class="card-label">Storefront</span>
                    <span class="card-value">
                        {{ is_array($returnRequest->store?->name) ? ($returnRequest->store->name['en'] ?? reset($returnRequest->store->name)) : ($returnRequest->store?->name ?? 'Marketplace Store') }}
                    </span>
                </div>
                <div class="card-row">
                    <span class="card-label">Return Reason</span>
                    <span class="card-value">{{ ucwords(str_replace('_', ' ', $returnRequest->reason)) }}</span>
                </div>
                <div class="card-row">
                    <span class="card-label">Preferred Resolution</span>
                    <span class="card-value">{{ ucwords(str_replace('_', ' ', $returnRequest->preferred_resolution)) }}</span>
                </div>
                <div class="card-row">
                    <span class="card-label">Estimated Refund</span>
                    <span class="card-value" style="color: #059669;">${{ number_format((float) $returnRequest->refund_amount, 2) }}</span>
                </div>
            </div>

            <div class="items-title">Items Included in Return</div>
            <div style="background-color: #fafafa; border: 1px solid #f1f5f9; border-radius: 12px; padding: 4px 16px; margin-bottom: 20px;">
                @foreach ($returnRequest->items as $item)
                    @php
                        $prodName = $item->orderItem?->product_name
                            ? (is_array($item->orderItem->product_name) ? ($item->orderItem->product_name['en'] ?? reset($item->orderItem->product_name)) : $item->orderItem->product_name)
                            : 'Product';
                    @endphp
                    <div class="item-row">
                        <div>
                            <div class="item-name">{{ $prodName }}</div>
                            <div class="item-meta">Condition: {{ ucfirst($item->condition) }} &bull; Qty: {{ $item->quantity }}</div>
                        </div>
                        <div style="font-weight: 700; color: #1e293b;">
                            ${{ number_format((float) $item->subtotal, 2) }}
                        </div>
                    </div>
                @endforeach
            </div>

            @if ($returnRequest->customer_notes)
                <div style="background-color: #f8fafc; border-left: 4px solid #0284c7; padding: 12px 16px; border-radius: 4px; font-size: 13px; color: #475569; margin-bottom: 24px;">
                    <strong>Your Notes:</strong> {{ $returnRequest->customer_notes }}
                </div>
            @endif

            <a href="{{ url('/returns/' . $returnRequest->return_number) }}" class="action-button">
                Track Return Progress
            </a>
        </div>

        <div class="footer">
            &copy; {{ date('Y') }} MV-Store Multi-Vendor Marketplace. All rights reserved.<br>
            If you have questions about your return, contact our customer support team anytime.
        </div>
    </div>
</body>
</html>
