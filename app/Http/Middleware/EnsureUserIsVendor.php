<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserIsVendor
{
    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user || (! $user->isVendor() && ! $user->isAdmin())) {
            abort(403, 'Unauthorized access: Vendor privileges required.');
        }

        return $next($request);
    }
}
