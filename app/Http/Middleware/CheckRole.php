<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Otorisasi berbasis role (RBAC).
 * Pemakaian: ->middleware('role:creator')  atau  ->middleware('role:creator,user')
 *
 * HARUS dipasang SETELAH auth:api, karena user baru bisa dikenali setelah token diperiksa.
 *   401 = belum login (ditolak auth:api)
 *   403 = sudah login tapi role tidak berhak (ditolak middleware ini)
 */
class CheckRole
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = auth('api')->user();

        if (!$user || !in_array($user->role, $roles, true)) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        return $next($request);
    }
}
