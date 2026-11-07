<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\SocialAccount;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Laravel\Socialite\Facades\Socialite;

class SocialAuthController extends Controller
{
    /**
     * Map provider aliases to Socialite driver names.
     */
    protected array $driverMap = [
        'google' => 'google',
        'facebook' => 'facebook',
        'x' => 'twitter-oauth-2',
        'twitter' => 'twitter-oauth-2',
    ];

    /**
     * Redirect to the social provider's authentication page.
     */
    public function redirect(Request $request, string $provider): RedirectResponse
    {
        $providerKey = strtolower($provider);

        if (! array_key_exists($providerKey, $this->driverMap)) {
            return redirect()->route('login')->withErrors([
                'social' => "Authentication provider [{$provider}] is not supported.",
            ]);
        }

        $driver = $this->driverMap[$providerKey];
        $configKey = $driver === 'twitter-oauth-2' ? 'twitter-oauth-2' : $providerKey;

        // Check if OAuth credentials are configured
        $clientId = config("services.{$configKey}.client_id");
        $clientSecret = config("services.{$configKey}.client_secret");

        if (empty($clientId) || empty($clientSecret)) {
            // If in local/debug mode, provide an optional quick test mock for development
            if (config('app.debug') && $request->has('dev_mock')) {
                return $this->handleDevMockLogin($providerKey);
            }

            $providerName = ucfirst($providerKey === 'x' ? 'X (Twitter)' : $providerKey);
            $envVar = strtoupper($providerKey === 'x' ? 'X' : $providerKey);

            return redirect()->route('login')->withErrors([
                'social' => "{$providerName} OAuth credentials are not set in your .env file. Please set {$envVar}_CLIENT_ID and {$envVar}_CLIENT_SECRET.",
            ])->with('unconfigured_provider', $providerKey);
        }

        try {
            $socialite = Socialite::driver($driver);

            if ($driver === 'twitter-oauth-2') {
                $socialite->scopes(['users.read', 'tweet.read']);
            }

            return $socialite->redirect();
        } catch (\Throwable $e) {
            Log::error("Socialite redirect error for {$provider}: ".$e->getMessage());

            return redirect()->route('login')->withErrors([
                'social' => "Unable to connect to {$provider}: ".$e->getMessage(),
            ]);
        }
    }

    /**
     * Handle the callback from the social provider.
     */
    public function callback(Request $request, string $provider): RedirectResponse
    {
        $providerKey = strtolower($provider);

        if (! array_key_exists($providerKey, $this->driverMap)) {
            return redirect()->route('login')->withErrors([
                'social' => "Unsupported social provider [{$provider}].",
            ]);
        }

        if ($request->has('error') || $request->has('error_description')) {
            $error = $request->input('error_description', $request->input('error', 'Authentication cancelled.'));

            return redirect()->route('login')->withErrors([
                'social' => "{$provider} sign in cancelled or failed: {$error}",
            ]);
        }

        $driver = $this->driverMap[$providerKey];

        try {
            $socialUser = Socialite::driver($driver)->user();
        } catch (\Throwable $e) {
            Log::error("Socialite callback error for {$provider}: ".$e->getMessage());

            return redirect()->route('login')->withErrors([
                'social' => "Failed to authenticate with {$provider}: ".$e->getMessage(),
            ]);
        }

        $providerId = (string) $socialUser->getId();
        $email = $socialUser->getEmail();
        $name = $socialUser->getName() ?? $socialUser->getNickname() ?? 'MV-Store Customer';
        $avatar = $socialUser->getAvatar();
        $nickname = $socialUser->getNickname();
        $token = $socialUser->token ?? null;
        $refreshToken = $socialUser->refreshToken ?? null;

        // 1. Check if social account already exists
        $account = SocialAccount::where('provider', $providerKey)
            ->where('provider_id', $providerId)
            ->first();

        if ($account) {
            $account->update([
                'token' => $token,
                'refresh_token' => $refreshToken,
                'nickname' => $nickname,
            ]);

            $user = $account->user;
            if ($avatar && empty($user->avatar)) {
                $user->update(['avatar' => $avatar]);
            }
        } else {
            // 2. Find or create user by email
            $user = null;
            if ($email) {
                $user = User::where('email', $email)->first();
            }

            if (! $user) {
                // If provider didn't return an email (e.g. some Twitter/X accounts), generate placeholder
                $effectiveEmail = $email ?: "{$providerKey}_{$providerId}@mvstore.internal";

                $user = User::create([
                    'name' => $name,
                    'email' => $effectiveEmail,
                    'avatar' => $avatar,
                    'email_verified_at' => now(),
                    'password' => null,
                ]);
            } else {
                if ($avatar && empty($user->avatar)) {
                    $user->update(['avatar' => $avatar]);
                }
            }

            $user->socialAccounts()->create([
                'provider' => $providerKey,
                'provider_id' => $providerId,
                'nickname' => $nickname,
                'token' => $token,
                'refresh_token' => $refreshToken,
            ]);
        }

        Auth::login($user, remember: true);
        $request->session()->regenerate();

        if ($user->isAdmin()) {
            return redirect()->intended(route('admin.dashboard'));
        }

        if ($user->isVendor()) {
            return redirect()->intended(route('vendor.dashboard'));
        }

        return redirect()->intended(route('home'));
    }

    /**
     * Quick dev test login when credentials are not configured yet and dev_mock is used.
     */
    protected function handleDevMockLogin(string $provider): RedirectResponse
    {
        $providerName = ucfirst($provider === 'x' ? 'X (Twitter)' : $provider);
        $mockId = 'mock_'.Str::random(10);
        $email = strtolower($provider).'.user@mv-store.test';

        $user = User::firstOrCreate(
            ['email' => $email],
            [
                'name' => "{$providerName} Demo User",
                'email_verified_at' => now(),
                'avatar' => "https://api.dicebear.com/7.x/bottts/svg?seed={$provider}",
                'password' => null,
            ]
        );

        SocialAccount::updateOrCreate(
            ['provider' => $provider, 'provider_id' => $mockId],
            [
                'user_id' => $user->id,
                'nickname' => strtolower($provider).'_user',
                'token' => 'mock_token',
            ]
        );

        Auth::login($user, remember: true);
        request()->session()->regenerate();

        $destination = $user->isAdmin()
            ? route('admin.dashboard')
            : ($user->isVendor() ? route('vendor.dashboard') : route('home'));

        return redirect()->intended($destination)->with('status', "Successfully signed in via {$providerName} (Demo Mode).");
    }
}
