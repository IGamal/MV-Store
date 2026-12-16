@php
    $isAr = app()->getLocale() === 'ar';
    $senderName = $isAr
        ? ($shipment->sender_address['name_ar'] ?? $store->name['ar'] ?? $shipment->sender_address['name'] ?? $store->name['en'] ?? 'المتجر')
        : ($shipment->sender_address['name'] ?? $store->name['en'] ?? 'Store Vendor');
    $recipientName = $shipment->recipient_address['name']
        ?? $shipment->recipient_address['full_name']
        ?? $shipment->recipient_address['recipient_name']
        ?? ($isAr ? 'العميل المستلم' : 'Recipient Customer');
    $recipientStreet = $shipment->recipient_address['address']
        ?? $shipment->recipient_address['street_address']
        ?? $shipment->recipient_address['address_line1']
        ?? ($isAr ? 'عنوان تسليم العميل' : 'Customer Delivery Address');
@endphp
<!DOCTYPE html>
<html lang="{{ $isAr ? 'ar' : 'en' }}" dir="{{ $isAr ? 'rtl' : 'ltr' }}">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $isAr ? 'بوليصة وملصق الشحن' : 'Air Waybill & Shipping Label' }} - {{ $shipment->tracking_number }}</title>
    <style>
        body {
            font-family: Arial, Helvetica, sans-serif;
            margin: 0;
            padding: 20px;
            background: #f4f6f8;
            color: #111827;
        }
        .label-container {
            max-width: 420px;
            margin: 0 auto;
            background: #fff;
            border: 2px dashed #374151;
            padding: 16px;
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
        }
        .header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 2px solid #111;
            padding-bottom: 8px;
            margin-bottom: 12px;
        }
        .carrier-name {
            font-size: 22px;
            font-weight: 900;
            text-transform: uppercase;
            letter-spacing: 1px;
        }
        .service-badge {
            font-size: 11px;
            font-weight: bold;
            background: #111;
            color: #fff;
            padding: 4px 8px;
            border-radius: 3px;
            text-transform: uppercase;
        }
        .awb-section {
            text-align: center;
            padding: 8px 0;
            border-bottom: 1px solid #e5e7eb;
        }
        .barcode-box {
            font-family: monospace;
            font-size: 28px;
            font-weight: bold;
            letter-spacing: 4px;
            margin: 6px 0;
            padding: 8px;
            background: #f9fafb;
            border: 1px solid #d1d5db;
        }
        .tracking-number {
            font-size: 14px;
            font-weight: 700;
        }
        .grid-addresses {
            display: grid;
            grid-template-columns: 1fr;
            gap: 12px;
            margin-top: 12px;
            font-size: 12px;
        }
        .address-box {
            border: 1px solid #d1d5db;
            padding: 8px;
            border-radius: 4px;
        }
        .address-box h4 {
            margin: 0 0 4px 0;
            font-size: 11px;
            text-transform: uppercase;
            color: #6b7280;
        }
        .meta-row {
            display: flex;
            justify-content: space-between;
            font-size: 11px;
            margin-top: 12px;
            padding-top: 8px;
            border-top: 1px solid #e5e7eb;
            color: #4b5563;
        }
        .print-btn {
            display: block;
            width: 100%;
            margin-top: 16px;
            padding: 10px;
            background: #2563eb;
            color: #fff;
            border: none;
            border-radius: 6px;
            font-size: 14px;
            font-weight: bold;
            cursor: pointer;
        }
        @media print {
            body {
                background: #fff;
                padding: 0;
            }
            .label-container {
                box-shadow: none;
                border: 2px solid #000;
                max-width: 100%;
            }
            .print-btn {
                display: none;
            }
        }
    </style>
</head>
<body>
    <div class="label-container">
        <div class="header">
            <div>
                <div class="carrier-name">{{ strtoupper($shipment->carrier) }} {{ $isAr ? 'إكسبرس' : 'EXPRESS' }}</div>
                <div style="font-size: 10px; color: #6b7280;">{{ $isAr ? 'شحن جوي سريع ذو أولوية' : 'PRIORITY AIR COURIER' }}</div>
            </div>
            <div class="service-badge">{{ $isAr ? match($shipment->carrier_service) {
                'Express Priority' => 'أولوية التوصيل السريع',
                'Worldwide Express' => 'شحن دولي سريع',
                'International Priority' => 'أولوية دولية',
                'Domestic First' => 'محلي ممتاز',
                default => $shipment->carrier_service,
            } : $shipment->carrier_service }}</div>
        </div>

        <div class="awb-section">
            <div style="font-size: 11px; color: #6b7280;">{{ $isAr ? 'بوليصة الشحن الجوي / باركود التتبع' : 'AIR WAYBILL / TRACKING BARCODE' }}</div>
            <div class="barcode-box" dir="ltr">||| | |||| | ||||| |||</div>
            <div class="tracking-number" dir="ltr">{{ $shipment->tracking_number }}</div>
            <div style="font-size: 11px; color: #4b5563; margin-top: 2px;">{{ $isAr ? 'رقم البوليصة' : 'AWB' }}: <span dir="ltr">{{ $shipment->awb_number }}</span></div>
        </div>

        <div class="grid-addresses">
            <div class="address-box">
                <h4>{{ $isAr ? 'الشحن من (البائع):' : 'Ship From (Vendor):' }}</h4>
                <strong>{{ $senderName }}</strong><br>
                {{ $shipment->sender_address['address'] ?? ($isAr ? 'موقع المتجر' : 'Store Location') }}<br>
                {{ $shipment->sender_address['city'] ?? 'Riyadh' }}, {{ $shipment->sender_address['country'] ?? 'Saudi Arabia' }}<br>
                {{ $isAr ? 'هاتف:' : 'Tel:' }} <span dir="ltr">{{ $shipment->sender_address['phone'] ?? '+966500000001' }}</span>
            </div>

            <div class="address-box">
                <h4>{{ $isAr ? 'الشحن إلى (العميل):' : 'Ship To (Customer):' }}</h4>
                <strong>{{ $recipientName }}</strong><br>
                {{ $recipientStreet }}<br>
                {{ $shipment->recipient_address['city'] ?? '' }} {{ $shipment->recipient_address['postal_code'] ?? '' }}<br>
                {{ $shipment->recipient_address['country'] ?? 'Saudi Arabia' }}<br>
                {{ $isAr ? 'هاتف:' : 'Tel:' }} <span dir="ltr">{{ $shipment->recipient_address['phone'] ?? 'N/A' }}</span>
            </div>
        </div>

        <div class="meta-row">
            <div><strong>{{ $isAr ? 'الطلب:' : 'Order:' }}</strong> <span dir="ltr">#{{ $order->order_number }}</span></div>
            <div><strong>{{ $isAr ? 'الوزن:' : 'Weight:' }}</strong> {{ number_format($shipment->weight_kg, 2) }} {{ $isAr ? 'كجم' : 'KG' }}</div>
            <div><strong>{{ $isAr ? 'التاريخ:' : 'Date:' }}</strong> <span dir="ltr">{{ $shipment->created_at->format('Y-m-d') }}</span></div>
        </div>

        <button class="print-btn" onclick="window.print()">{{ $isAr ? 'طباعة ملصق الشحن' : 'Print Shipping Label' }}</button>
    </div>
</body>
</html>
