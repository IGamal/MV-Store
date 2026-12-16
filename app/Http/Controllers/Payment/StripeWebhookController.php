<?php

namespace App\Http\Controllers\Payment;

use App\Http\Controllers\Controller;
use App\Models\PaymentTransaction;
use App\Services\StripePaymentService;
use Exception;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Stripe\Exception\SignatureVerificationException;
use Stripe\Webhook;

class StripeWebhookController extends Controller
{
    public function __construct(
        protected StripePaymentService $stripeService
    ) {}

    /**
     * Handle incoming Stripe webhook notifications.
     */
    public function handle(Request $request): JsonResponse
    {
        $payload = $request->getContent();
        $sigHeader = $request->header('Stripe-Signature');
        $webhookSecret = config('services.stripe.webhook_secret');

        $event = null;

        if (!empty($webhookSecret) && !empty($sigHeader)) {
            try {
                $event = Webhook::constructEvent($payload, $sigHeader, $webhookSecret);
            } catch (SignatureVerificationException $e) {
                Log::warning('Stripe Webhook Signature Verification Failed: ' . $e->getMessage());
                return response()->json(['error' => 'Invalid signature'], 400);
            } catch (Exception $e) {
                Log::error('Stripe Webhook Error: ' . $e->getMessage());
                return response()->json(['error' => 'Webhook error'], 400);
            }
        } else {
            // Development fallback when webhook secret is not yet set
            $data = json_decode($payload, true);
            if (!is_array($data) || empty($data['type'])) {
                return response()->json(['error' => 'Invalid payload'], 400);
            }
            $event = json_decode($payload);
        }

        try {
            switch ($event->type) {
                case 'checkout.session.completed':
                    $session = $event->data->object;
                    $metadataType = $session->metadata->type ?? null;

                    if ($metadataType === 'store_order') {
                        $this->stripeService->handleOrderPaymentSuccess($session->id);
                    } elseif ($metadataType === 'wallet_topup') {
                        $this->stripeService->handleWalletTopupSuccess($session->id);
                    }
                    break;

                case 'payment_intent.payment_failed':
                    $paymentIntent = $event->data->object;
                    PaymentTransaction::where('stripe_payment_intent_id', $paymentIntent->id)
                        ->update(['status' => 'failed']);
                    break;

                default:
                    Log::info("Unhandled Stripe webhook event: {$event->type}");
                    break;
            }
        } catch (Exception $e) {
            Log::error('Error processing Stripe event: ' . $e->getMessage());
            return response()->json(['error' => 'Event processing error'], 500);
        }

        return response()->json(['received' => true]);
    }
}
