<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Return Request #{{ $returnRequest->return_number }} Status Update</title>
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
        .header.approved {
            background: linear-gradient(135deg, #0ea5e9 0%, #0284c7 100%);
        }
        .header.in_transit {
            background: linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%);
        }
        .header.received {
            background: linear-gradient(135deg, #06b6d4 0%, #0891b2 100%);
        }
        .header.completed {
            background: linear-gradient(135deg, #10b981 0%, #059669 100%);
        }
        .header.rejected, .header.cancelled {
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
        .status-pill.approved {
            background-color: #f0f9ff;
            color: #0369a1;
            border: 1px solid #bae6fd;
        }
        .status-pill.in_transit {
            background-color: #f5f3ff;
            color: #6d28d9;
            border: 1px solid #ddd6fe;
        }
        .status-pill.received {
            background-color: #ecfeff;
            color: #0e7490;
            border: 1px solid #a5f3fc;
        }
        .status-pill.completed {
            background-color: #ecfdf5;
            color: #047857;
            border: 1px solid #a7f3d0;
        }
        .status-pill.rejected, .status-pill.cancelled {
            background-color: #fef2f2;
            color: #b91c1c;
            border: 1px solid #fecaca;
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
        .action-button {
            display: block;
            width: fit-content;
            margin: 28px auto 8px auto;
            background-color: #0f172a;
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
        <div class="header {{ $status }}">
            @if ($status === 'approved')
                <h1>Return Request Approved!</h1>
                <p>Return #{{ $returnRequest->return_number }}</p>
            @elseif ($status === 'in_transit')
                <h1>Return Package In Transit</h1>
                <p>Tracking #{{ $returnRequest->tracking_number ?? 'Available' }}</p>
            @elseif ($status === 'received')
                <h1>Package Received at Facility</h1>
                <p>Return #{{ $returnRequest->return_number }}</p>
            @elseif ($status === 'completed')
                <h1>Return Completed & Refund Issued</h1>
                <p>Amount: ${{ number_format((float) $returnRequest->refund_amount, 2) }}</p>
            @elseif ($status === 'rejected')
                <h1>Return Request Declined</h1>
                <p>Return #{{ $returnRequest->return_number }}</p>
            @else
                <h1>Return Request Status Update</h1>
                <p>Return #{{ $returnRequest->return_number }}</p>
            @endif
        </div>

        <div class="content">
            <span class="status-pill {{ $status }}">
                {{ str_replace('_', ' ', $status) }}
            </span>

            <div class="greeting">
                Hello {{ $returnRequest->user->name ?? 'Customer' }},
            </div>

            <div class="message">
                @if ($status === 'approved')
                    Great news! Your return request for Order <strong>#{{ $returnRequest->order->order_number ?? '' }}</strong> has been <strong>approved</strong>.
                    Please package your items securely and ship them to the return address provided below or in your portal.
                @elseif ($status === 'in_transit')
                    We've recorded your carrier tracking number (<strong>{{ $returnRequest->tracking_number }}</strong> via {{ $returnRequest->shipping_carrier }}). The package is on its way to the inspection facility.
                @elseif ($status === 'received')
                    The returned merchandise has arrived safely at our facility. Our inspection team is reviewing the package condition to finalize your refund.
                @elseif ($status === 'completed')
                    Your return has been successfully inspected and completed! A refund of <strong>${{ number_format((float) $returnRequest->refund_amount, 2) }}</strong> has been authorized to your payment method.
                @elseif ($status === 'rejected')
                    We regret to inform you that your return request could not be accepted at this time based on the merchant return policy.
                @elseif ($status === 'cancelled')
                    Your return request has been marked as cancelled.
                @else
                    There has been an update regarding your return request #{{ $returnRequest->return_number }}.
                @endif
            </div>

            @if ($notes)
                <div style="background-color: #f8fafc; border-left: 4px solid #0f172a; padding: 12px 16px; border-radius: 4px; font-size: 13px; color: #334155; margin-bottom: 24px;">
                    <strong>Merchant Notes / Instructions:</strong><br>
                    {{ $notes }}
                </div>
            @endif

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
                @if ($returnRequest->tracking_number)
                    <div class="card-row">
                        <span class="card-label">Carrier & Tracking</span>
                        <span class="card-value">{{ $returnRequest->shipping_carrier }}: {{ $returnRequest->tracking_number }}</span>
                    </div>
                @endif
                <div class="card-row">
                    <span class="card-label">Refund Amount</span>
                    <span class="card-value" style="color: #059669;">${{ number_format((float) $returnRequest->refund_amount, 2) }}</span>
                </div>
            </div>

            <a href="{{ url('/returns/' . $returnRequest->return_number) }}" class="action-button">
                View Return Details in Portal
            </a>
        </div>

        <div class="footer">
            &copy; {{ date('Y') }} MV-Store Multi-Vendor Marketplace. All rights reserved.<br>
            If you need further help, please visit our Help Center or contact customer service.
        </div>
    </div>
</body>
</html>
