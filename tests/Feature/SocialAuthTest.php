<?php

namespace Tests\Feature;

use App\Models\SocialAccount;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Socialite\Contracts\Provider as SocialiteProvider;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\User as SocialiteUser;
use Mockery;
use Tests\TestCase;

class SocialAuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_unsupported_provider_redirect_returns_error(): void
    {
        $response = $this->get('/auth/unsupported/redirect');

        $response->assertRedirect('/login');
        $response->assertSessionHasErrors('social');
    }

    public function test_unconfigured_provider_redirect_in_normal_mode_warns_user(): void
    {
        $response = $this->get('/auth/google/redirect');

        $response->assertRedirect('/login');
        $response->assertSessionHasErrors('social');
    }

    public function test_dev_mock_login_creates_and_authenticates_google_user(): void
    {
        $response = $this->get('/auth/google/redirect?dev_mock=1');

        $response->assertRedirect(route('dashboard'));
        $this->assertAuthenticated();

        $user = User::where('email', 'google.user@mv-store.test')->first();
        $this->assertNotNull($user);
        $this->assertEquals('Google Demo User', $user->name);

        $socialAccount = SocialAccount::where('user_id', $user->id)
            ->where('provider', 'google')
            ->first();
        $this->assertNotNull($socialAccount);
    }

    public function test_dev_mock_login_creates_and_authenticates_facebook_user(): void
    {
        $response = $this->get('/auth/facebook/redirect?dev_mock=1');

        $response->assertRedirect(route('dashboard'));
        $this->assertAuthenticated();

        $user = User::where('email', 'facebook.user@mv-store.test')->first();
        $this->assertNotNull($user);

        $socialAccount = SocialAccount::where('user_id', $user->id)
            ->where('provider', 'facebook')
            ->first();
        $this->assertNotNull($socialAccount);
    }

    public function test_dev_mock_login_creates_and_authenticates_x_user(): void
    {
        $response = $this->get('/auth/x/redirect?dev_mock=1');

        $response->assertRedirect(route('dashboard'));
        $this->assertAuthenticated();

        $user = User::where('email', 'x.user@mv-store.test')->first();
        $this->assertNotNull($user);

        $socialAccount = SocialAccount::where('user_id', $user->id)
            ->where('provider', 'x')
            ->first();
        $this->assertNotNull($socialAccount);
    }

    public function test_oauth_callback_creates_new_user_and_social_account(): void
    {
        $mockSocialUser = new SocialiteUser;
        $mockSocialUser->id = 'google_123456';
        $mockSocialUser->name = 'Jane Doe';
        $mockSocialUser->email = 'jane@example.com';
        $mockSocialUser->avatar = 'https://example.com/jane.jpg';
        $mockSocialUser->token = 'token_abc';

        $mockProvider = Mockery::mock(SocialiteProvider::class);
        $mockProvider->shouldReceive('user')->once()->andReturn($mockSocialUser);

        Socialite::shouldReceive('driver')->with('google')->andReturn($mockProvider);

        $response = $this->get('/auth/google/callback');

        $response->assertRedirect(route('dashboard'));
        $this->assertAuthenticated();

        $user = User::where('email', 'jane@example.com')->first();
        $this->assertNotNull($user);
        $this->assertEquals('Jane Doe', $user->name);
        $this->assertEquals('https://example.com/jane.jpg', $user->avatar);

        $socialAccount = SocialAccount::where('user_id', $user->id)->first();
        $this->assertNotNull($socialAccount);
        $this->assertEquals('google', $socialAccount->provider);
        $this->assertEquals('google_123456', $socialAccount->provider_id);
    }

    public function test_oauth_callback_links_existing_user_with_same_email(): void
    {
        $existingUser = User::factory()->create([
            'email' => 'alex@example.com',
            'name' => 'Alex Smith',
        ]);

        $mockSocialUser = new SocialiteUser;
        $mockSocialUser->id = 'fb_999888';
        $mockSocialUser->name = 'Alex Smith';
        $mockSocialUser->email = 'alex@example.com';
        $mockSocialUser->token = 'fb_token';

        $mockProvider = Mockery::mock(SocialiteProvider::class);
        $mockProvider->shouldReceive('user')->once()->andReturn($mockSocialUser);

        Socialite::shouldReceive('driver')->with('facebook')->andReturn($mockProvider);

        $response = $this->get('/auth/facebook/callback');

        $response->assertRedirect(route('dashboard'));
        $this->assertAuthenticatedAs($existingUser);

        $this->assertDatabaseHas('social_accounts', [
            'user_id' => $existingUser->id,
            'provider' => 'facebook',
            'provider_id' => 'fb_999888',
        ]);
    }
}
