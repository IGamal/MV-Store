<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Review Status Update - MV-Store</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            background-color: #f8fafc;
            margin: 0;
            padding: 24px;
            color: #1e293b;
        }
        .container {
            max-width: 600px;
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
            background: linear-gradient(135deg, #10b981 0%, #059669 100%);
        }
        .header.deleted {
            background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
        }
        .header h1 {
            margin: 0 0 6px 0;
            font-size: 22px;
            font-weight: 800;
        }
        .header p {
            margin: 0;
            font-size: 13px;
            opacity: 0.95;
        }
        .content {
            padding: 28px;
        }
        .review-box {
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            padding: 16px;
            margin: 20px 0;
        }
        .stars {
            color: #f59e0b;
            font-size: 16px;
            margin-bottom: 8px;
        }
        .comment-text {
            font-size: 13px;
            line-height: 1.6;
            color: #334155;
            font-style: italic;
        }
        .button {
            display: inline-block;
            background: #0f172a;
            color: #ffffff !important;
            padding: 12px 24px;
            border-radius: 9999px;
            text-decoration: none;
            font-size: 13px;
            font-weight: 700;
            margin: 16px 0;
        }
        .footer {
            background: #f1f5f9;
            padding: 20px;
            text-align: center;
            font-size: 11px;
            color: #64748b;
            border-top: 1px solid #e2e8f0;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header {{ $status === 'approved' ? 'approved' : 'deleted' }}">
            @if($status === 'approved')
                <h1>Review Approved!</h1>
                <p>Your product review is now live on MV-Store</p>
            @else
                <h1>Review Update</h1>
                <p>Your product review has been removed by administration</p>
            @endif
        </div>

        <div class="content">
            <p style="font-size: 14px; margin-top: 0;">
                Hello <strong>{{ $review->user->name ?? 'Customer' }}</strong>,
            </p>

            @if($status === 'approved')
                <p style="font-size: 13px; line-height: 1.6; color: #475569;">
                    Thank you for sharing your feedback on <strong>{{ $productName }}</strong>. Our moderation team has reviewed and approved your submission. Other shoppers can now read your thoughts and benefit from your experience!
                </p>
            @else
                <p style="font-size: 13px; line-height: 1.6; color: #475569;">
                    We are writing to inform you that your review for <strong>{{ $productName }}</strong> has been deleted following our marketplace moderation review.
                </p>
                <p style="font-size: 12px; color: #64748b;">
                    Reviews must adhere to our Community Guidelines and cannot include profanity, personal information, or off-topic dispute text.
                </p>
            @endif

            <div class="review-box">
                <div style="font-size: 12px; font-weight: 700; color: #64748b; margin-bottom: 6px;">
                    YOUR REVIEW FOR {{ strtoupper($productName ?? 'PRODUCT') }}
                </div>
                <div class="stars">
                    @for($i = 1; $i <= 5; $i++)
                        {{ $i <= $review->rating ? '★' : '☆' }}
                    @endfor
                    <span style="font-size: 12px; font-weight: 700; color: #1e293b; margin-left: 4px;">{{ $review->rating }}.0</span>
                </div>
                <div class="comment-text">
                    "{{ $review->comment }}"
                </div>
            </div>

            @if($status === 'approved' && $review->product?->slug)
                <div style="text-align: center;">
                    <a href="{{ url('/products/' . $review->product->slug) }}" class="button">
                        View Product on Storefront
                    </a>
                </div>
            @endif

            <p style="font-size: 12px; color: #64748b; margin-top: 24px;">
                If you have any questions or require assistance, feel free to contact our customer support team anytime.
            </p>
        </div>

        <div class="footer">
            <p style="margin: 0;">&copy; {{ date('Y') }} MV-Store Multi-Vendor Marketplace. All rights reserved.</p>
        </div>
    </div>
</body>
</html>
