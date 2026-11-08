<?php

namespace App\Http\Responses;

use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Laravel\Fortify\Contracts\RegisterResponse as RegisterResponseContract;

class RegisterResponse implements RegisterResponseContract
{
    /**
     * Create an HTTP response that represents the object.
     *
     * @param  \Illuminate\Http\Request  $request
     * @return \Symfony\Component\HttpFoundation\Response
     */
    public function toResponse($request): RedirectResponse
    {
        /** @var User|null $user */
        $user = $request->user();

        $redirect = $request->input('redirect') ?: $request->query('redirect');
        if ($redirect && is_string($redirect) && str_starts_with($redirect, '/')) {
            return redirect($redirect);
        }

        if ($user && $user->isAdmin()) {
            return redirect()->intended(route('admin.dashboard'));
        }

        if ($user && $user->isVendor()) {
            return redirect()->intended(route('vendor.dashboard'));
        }

        if ($user && $user->isCustomerService()) {
            return redirect()->intended(route('cs.dashboard'));
        }

        return redirect()->intended(route('home'));
    }
}
