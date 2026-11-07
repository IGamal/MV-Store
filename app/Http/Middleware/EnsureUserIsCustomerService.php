<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserIsCustomerService
{
    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (! $user || (! $user->isCustomerService() && ! $user->isAdmin())) {
            abort(403, 'Unauthorized access: Customer Service or Admin privileges required.');
        }

        return $next($request);
    }
}
