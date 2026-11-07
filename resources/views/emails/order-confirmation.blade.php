<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Order Confirmation #{{ $order->order_number }}</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            background-color: #f4f5f7;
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
            background: linear-gradient(135deg, #4f46e5 0%, #3b82f6 100%);
            padding: 32px 28px;
            color: #ffffff;
            text-align: center;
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
            opacity: 0.9;
        }
        .content {
            padding: 28px;
        }
        .order-badge {
            display: inline-block;
            background-color: #f1f5f9;
            color: #334155;
            padding: 6px 14px;
            border-radius: 9999px;
            font-size: 12px;
            font-weight: 700;
            margin-bottom: 20px;
        }
        .section-title {
            font-size: 14px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            color: #64748b;
            margin-top: 24px;
            margin-bottom: 12px;
            border-bottom: 1px solid #f1f5f9;
            padding-bottom: 6px;
        }
        .items-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 20px;
        }
        .items-table th {
            text-align: left;
            font-size: 11px;
            color: #94a3b8;
            text-transform: uppercase;
            padding: 8px 4px;
            border-bottom: 1px solid #e2e8f0;
        }
        .items-table td {
            padding: 12px 4px;
            font-size: 13px;
            border-bottom: 1px solid #f1f5f9;
            vertical-align: top;
        }
        .items-table td.qty {
            text-align: center;
            width: 40px;
        }
        .items-table td.price {
            text-align: right;
            font-weight: 700;
            width: 80px;
        }
        .store-tag {
            display: block;
            font-size: 11px;
            color: #6366f1;
            font-weight: 600;
            margin-top: 2px;
        }
        .summary-table {
            width: 100%;
            margin-top: 16px;
            border-collapse: collapse;
        }
        .summary-table td {
            padding: 6px 0;
            font-size: 13px;
            color: #64748b;
        }
        .summary-table td.value {
            text-align: right;
            font-weight: 600;
            color: #0f172a;
        }
        .summary-table tr.total-row td {
            font-size: 16px;
            font-weight: 800;
            color: #0f172a;
            border-top: 2px solid #e2e8f0;
            padding-top: 12px;
        }
        .summary-table tr.total-row td.value {
            color: #4f46e5;
        }
        .address-box {
            background-color: #f8fafc;
            border-radius: 12px;
            padding: 16px;
            font-size: 12px;
            line-height: 1.6;
            color: #475569;
            border: 1px solid #e2e8f0;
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
    <div class="container">
        <div class="header">
            <h1>MV-Store Multi-Vendor Marketplace</h1>
            <p>Thank you for your order, {{ $order->user->name ?? 'Valued Customer' }}!</p>
        </div>

        <div class="content">
            <div style="text-align: center;">
                <span class="order-badge">Order #{{ $order->order_number }}</span>
            </div>

            <p style="font-size: 14px; line-height: 1.5; margin: 0 0 16px 0;">
                We have received your order and our certified merchants have been notified to dispatch your items with platform buyer protection.
            </p>

            <div class="section-title">Order Items</div>
            <table class="items-table">
                <thead>
                    <tr>
                        <th>Product</th>
                        <th class="qty">Qty</th>
                        <th class="price">Subtotal</th>
                    </tr>
                </thead>
                <tbody>
                    @foreach($order->items as $item)
                        @php
                            $prodName = is_array($item->product_name) ? ($item->product_name['en'] ?? reset($item->product_name)) : $item->product_name;
                            $storeName = is_array($item->store?->name) ? ($item->store->name['en'] ?? reset($item->store->name)) : ($item->store?->name ?? 'Merchant');
                        @endphp
                        <tr>
                            <td>
                                <strong>{{ $prodName }}</strong>
                                <span class="store-tag">Sold by {{ $storeName }}</span>
                            </td>
                            <td class="qty">{{ $item->quantity }}</td>
                            <td class="price">${{ number_format($item->price * $item->quantity, 2) }}</td>
                        </tr>
                    @endforeach
                </tbody>
            </table>

            <table class="summary-table">
                <tr>
                    <td>Items Subtotal</td>
                    <td class="value">${{ number_format($order->subtotal, 2) }}</td>
                </tr>
                @if((float) $order->discount > 0)
                    <tr>
                        <td style="color: #16a34a;">Coupon Discount</td>
                        <td class="value" style="color: #16a34a;">-${{ number_format($order->discount, 2) }}</td>
                    </tr>
                @endif
                <tr>
                    <td>Shipping Fee</td>
                    <td class="value">
                        @if((float) $order->shipping_fee == 0)
                            <span style="color: #16a34a;">FREE</span>
                        @else
                            ${{ number_format($order->shipping_fee, 2) }}
                        @endif
                    </td>
                </tr>
                @if((float) $order->tax > 0)
                    <tr>
                        <td>Estimated Tax</td>
                        <td class="value">${{ number_format($order->tax, 2) }}</td>
                    </tr>
                @endif
                <tr class="total-row">
                    <td>Total Paid / Due</td>
                    <td class="value">${{ number_format($order->total, 2) }}</td>
                </tr>
            </table>

            <div class="section-title">Shipping Address</div>
            <div class="address-box">
                @php $addr = $order->shipping_address ?? []; @endphp
                <strong>{{ $addr['full_name'] ?? $order->user->name ?? 'Customer' }}</strong><br>
                {{ $addr['street_address'] ?? '' }}<br>
                {{ $addr['city'] ?? '' }}{{ isset($addr['district']) && $addr['district'] ? ', ' . $addr['district'] : '' }}, {{ $addr['country'] ?? '' }} {{ $addr['postal_code'] ?? '' }}<br>
                Phone: {{ $addr['phone'] ?? 'N/A' }}
            </div>

            <div class="btn-wrapper">
                <a href="{{ url('/orders/' . $order->order_number) }}" class="btn">View Order in Your Account</a>
            </div>
        </div>

        <div class="footer">
            &copy; {{ date('Y') }} MV-Store Multi-Vendor E-Commerce. All rights reserved.<br>
            Protected by Multi-Vendor Escrow & Buyer Satisfaction Guarantee.
        </div>
    </div>
</body>
</html>
