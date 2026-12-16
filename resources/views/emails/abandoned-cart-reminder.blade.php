<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Did you leave something behind?</title>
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
            margin: 0 0 8px 0;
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
        .badge {
            display: inline-block;
            background-color: #fef3c7;
            color: #92400e;
            padding: 6px 14px;
            border-radius: 9999px;
            font-size: 12px;
            font-weight: 700;
            margin-bottom: 20px;
        }
        .intro-text {
            font-size: 14px;
            line-height: 1.6;
            margin: 0 0 20px 0;
            color: #334155;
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
            vertical-align: middle;
        }
        .items-table td.qty {
            text-align: center;
            width: 40px;
            color: #64748b;
        }
        .items-table td.price {
            text-align: right;
            font-weight: 700;
            width: 90px;
            color: #0f172a;
        }
        .product-meta {
            display: flex;
            align-items: center;
            gap: 12px;
        }
        .product-img {
            width: 48px;
            height: 48px;
            border-radius: 8px;
            object-fit: cover;
            background-color: #f1f5f9;
            border: 1px solid #e2e8f0;
        }
        .product-title {
            font-weight: 700;
            color: #0f172a;
            display: block;
        }
        .store-tag {
            display: block;
            font-size: 11px;
            color: #6366f1;
            font-weight: 600;
            margin-top: 2px;
        }
        .options-tag {
            display: block;
            font-size: 11px;
            color: #64748b;
            margin-top: 2px;
        }
        .summary-box {
            background-color: #f8fafc;
            border-radius: 12px;
            padding: 16px 20px;
            margin-top: 16px;
            border: 1px solid #e2e8f0;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        .summary-label {
            font-size: 14px;
            font-weight: 600;
            color: #64748b;
        }
        .summary-amount {
            font-size: 20px;
            font-weight: 800;
            color: #4f46e5;
        }
        .btn-wrapper {
            text-align: center;
            margin: 32px 0 24px 0;
        }
        .btn {
            display: inline-block;
            background: linear-gradient(135deg, #4f46e5 0%, #3b82f6 100%);
            color: #ffffff !important;
            padding: 14px 36px;
            border-radius: 9999px;
            font-size: 14px;
            font-weight: 700;
            text-decoration: none;
            box-shadow: 0 4px 10px rgba(79, 70, 229, 0.35);
        }
        .trust-grid {
            margin-top: 24px;
            padding-top: 20px;
            border-top: 1px solid #e2e8f0;
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 12px;
            text-align: center;
        }
        .trust-item {
            font-size: 11px;
            color: #64748b;
            line-height: 1.4;
        }
        .trust-item strong {
            display: block;
            color: #1e293b;
            margin-bottom: 2px;
        }
        .footer {
            background-color: #f8fafc;
            padding: 20px 28px;
            text-align: center;
            font-size: 11px;
            color: #94a3b8;
            border-top: 1px solid #e2e8f0;
            line-height: 1.6;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>MV-Store Marketplace</h1>
            <p>Your shopping cart is waiting for you!</p>
        </div>

        <div class="content">
            <div style="text-align: center;">
                <span class="badge">Items Still Saved In Your Cart</span>
            </div>

            <p class="intro-text">
                Hello {{ $cart->user->name ?? 'there' }},<br><br>
                We noticed you left some great items in your shopping cart. Popular marketplace items can sell out quickly, so we saved your cart for you so you can easily pick up right where you left off.
            </p>

            <div class="section-title">Saved Items</div>
            <table class="items-table">
                <thead>
                    <tr>
                        <th>Product</th>
                        <th class="qty">Qty</th>
                        <th class="price">Price</th>
                    </tr>
                </thead>
                <tbody>
                    @foreach($cartItems as $item)
                        @php
                            $prodName = is_array($item['name'] ?? null)
                                ? ($item['name']['en'] ?? reset($item['name']))
                                : ($item['name'] ?? 'Item');

                            $storeName = is_array($item['storeName'] ?? null)
                                ? ($item['storeName']['en'] ?? reset($item['storeName']))
                                : ($item['storeName'] ?? null);

                            $img = $item['image'] ?? null;
                            if ($img && !str_starts_with($img, 'http')) {
                                $img = url('storage/' . ltrim($img, '/'));
                            }

                            $price = (float) ($item['price'] ?? 0);
                            $qty = (int) ($item['quantity'] ?? 1);
                            $options = $item['selectedOptions'] ?? [];
                        @endphp
                        <tr>
                            <td>
                                <div class="product-meta">
                                    @if($img)
                                        <img src="{{ $img }}" alt="{{ $prodName }}" class="product-img">
                                    @endif
                                    <div>
                                        <span class="product-title">{{ $prodName }}</span>
                                        @if($storeName)
                                            <span class="store-tag">Sold by {{ $storeName }}</span>
                                        @endif
                                        @if(!empty($options))
                                            <span class="options-tag">
                                                @foreach($options as $optK => $optV)
                                                    {{ ucfirst($optK) }}: {{ $optV }}@if(!$loop->last), @endif
                                                @endforeach
                                            </span>
                                        @endif
                                    </div>
                                </div>
                            </td>
                            <td class="qty">&times; {{ $qty }}</td>
                            <td class="price">${{ number_format($price * $qty, 2) }}</td>
                        </tr>
                    @endforeach
                </tbody>
            </table>

            <div class="summary-box">
                <span class="summary-label">Estimated Subtotal:</span>
                <span class="summary-amount">${{ number_format($subtotal, 2) }}</span>
            </div>

            <div class="btn-wrapper">
                <a href="{{ url('/checkout') }}" class="btn">Complete Your Order Now</a>
            </div>

            <div class="trust-grid">
                <div class="trust-item">
                    <strong>Buyer Protection</strong>
                    Funds held in escrow until delivery is verified.
                </div>
                <div class="trust-item">
                    <strong>30-Day Returns</strong>
                    Hassle-free returns on eligible merchandise.
                </div>
                <div class="trust-item">
                    <strong>Verified Merchants</strong>
                    Shop directly from certified marketplace stores.
                </div>
            </div>
        </div>

        <div class="footer">
            &copy; {{ date('Y') }} MV-Store Multi-Vendor E-Commerce. All rights reserved.<br>
            If you already completed this order or no longer want these items, you can safely ignore this email.
        </div>
    </div>
</body>
</html>
