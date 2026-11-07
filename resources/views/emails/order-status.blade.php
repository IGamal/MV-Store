<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Order Status Update #{{ $order->order_number }}</title>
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
        .header.processing {
            background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
        }
        .header.shipped {
            background: linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%);
        }
        .header.cancelled, .header.declined {
            background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
        }
        .header.delivered {
            background: linear-gradient(135deg, #10b981 0%, #059669 100%);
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
        .status-pill.processing {
            background-color: #eff6ff;
            color: #1d4ed8;
            border: 1px solid #bfdbfe;
        }
        .status-pill.shipped {
            background-color: #f5f3ff;
            color: #6d28d9;
            border: 1px solid #ddd6fe;
        }
        .status-pill.cancelled, .status-pill.declined {
            background-color: #fef2f2;
            color: #b91c1c;
            border: 1px solid #fecaca;
        }
        .status-pill.delivered {
            background-color: #ecfdf5;
            color: #047857;
            border: 1px solid #a7f3d0;
        }
        .info-card {
            background-color: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            padding: 16px 20px;
            margin-bottom: 24px;
            font-size: 13px;
            line-height: 1.6;
        }
        .info-card strong {
            color: #0f172a;
        }
        .section-title {
            font-size: 13px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            color: #64748b;
            margin-top: 24px;
            margin-bottom: 12px;
            border-bottom: 1px solid #f1f5f9;
            padding-bottom: 6px;
        }
        .item-box {
            display: flex;
            align-items: center;
            justify-content: space-between;
            background: #ffffff;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            padding: 14px 16px;
            margin-bottom: 12px;
        }
        .item-title {
            font-size: 14px;
            font-weight: 700;
            color: #0f172a;
            margin-bottom: 3px;
        }
        .item-meta {
            font-size: 12px;
            color: #64748b;
        }
        .item-price {
            font-size: 14px;
            font-weight: 800;
            color: #0f172a;
            text-align: right;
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
        $statusKey = in_array($status, ['cancelled', 'declined']) ? 'declined' : $status;
        $storeName = $store ? (is_array($store->name) ? ($store->name['en'] ?? reset($store->name)) : $store->name) : 'Merchant';
    @endphp

    <div class="container">
        <div class="header {{ $statusKey }}">
            @if($status === 'processing')
                <h1>Order Item Accepted!</h1>
                <p>{{ $storeName }} has accepted and is preparing your order</p>
            @elseif($status === 'shipped')
                <h1>Your Order Has Been Shipped! 🚀</h1>
                <p>{{ $storeName }} has dispatched your shipment</p>
            @elseif(in_array($status, ['cancelled', 'declined']))
                <h1>Order Item Declined</h1>
                <p>Update regarding your order from {{ $storeName }}</p>
            @elseif($status === 'delivered')
                <h1>Order Item Delivered! 🎉</h1>
                <p>Your item has arrived successfully</p>
            @else
                <h1>Order Status Update</h1>
                <p>Your order status has been updated to {{ ucfirst($status) }}</p>
            @endif
        </div>

        <div class="content">
            <div style="text-align: center;">
                <span class="status-pill {{ $statusKey }}">
                    @if($status === 'processing')
                        ✓ Accepted / Processing
                    @elseif($status === 'shipped')
                        📦 Shipped & In Transit
                    @elseif(in_array($status, ['cancelled', 'declined']))
                        ✕ Declined / Cancelled
                    @elseif($status === 'delivered')
                        ✓ Delivered
                    @else
                        {{ ucfirst($status) }}
                    @endif
                </span>
            </div>

            <p style="font-size: 14px; line-height: 1.6; margin: 0 0 20px 0;">
                Hello <strong>{{ $order->user->name ?? 'Valued Customer' }}</strong>,<br>
                @if($status === 'processing')
                    The merchant <strong>{{ $storeName }}</strong> has accepted your order item. It has been moved into processing and is currently being packed.
                @elseif($status === 'shipped')
                    Your shipment from <strong>{{ $storeName }}</strong> has been officially marked as <strong>shipped</strong> and is now on its way to your destination address.
                @elseif(in_array($status, ['cancelled', 'declined']))
                    We regret to inform you that <strong>{{ $storeName }}</strong> was unable to accept or fulfill this item. The item has been cancelled and any corresponding escrow charge will be refunded.
                @elseif($status === 'delivered')
                    Your shipment from <strong>{{ $storeName }}</strong> has been marked as delivered. We hope you love your purchase!
                @else
                    Your order status has been updated to <strong>{{ ucfirst($status) }}</strong> by <strong>{{ $storeName }}</strong>.
                @endif
            </p>

            <div class="info-card">
                <div><strong>Order Number:</strong> #{{ $order->order_number }}</div>
                <div><strong>Status:</strong> {{ ucfirst($status) }}</div>
                <div><strong>Merchant:</strong> {{ $storeName }}</div>
                <div><strong>Total Order Amount:</strong> ${{ number_format($order->total, 2) }}</div>
            </div>

            @if($orderItem)
                <div class="section-title">Item Details</div>
                @php
                    $prodName = is_array($orderItem->product_name) ? ($orderItem->product_name['en'] ?? reset($orderItem->product_name)) : $orderItem->product_name;
                @endphp
                <div class="item-box">
                    <div>
                        <div class="item-title">{{ $prodName }}</div>
                        <div class="item-meta">Quantity: {{ $orderItem->quantity }} &bull; Sold by {{ $storeName }}</div>
                    </div>
                    <div class="item-price">
                        ${{ number_format($orderItem->price * $orderItem->quantity, 2) }}
                    </div>
                </div>
            @endif

            <div class="btn-wrapper">
                <a href="{{ url('/orders/' . $order->order_number) }}" class="btn">View Order Details in Account</a>
            </div>
        </div>

        <div class="footer">
            &copy; {{ date('Y') }} MV-Store Multi-Vendor E-Commerce. All rights reserved.<br>
            Protected by Multi-Vendor Escrow & Buyer Satisfaction Guarantee.
        </div>
    </div>
</body>
</html>
