<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureRole
{
    /**
     * Handle an incoming request.
     *
     * @param  array<string>  ...$roles
     */
    public function handle(Request $request, Closure $next, ...$roles): Response
    {
        $user = $request->user();

        if (!$user) {
            return response()->json([
                'message' => 'Forbidden.',
                'errors' => [
                    'role' => ['You do not have permission to access this resource.'],
                ],
            ], 403);
        }

        // Gérer les rôles séparés par des virgules (ex: role:admin,prof)
        $allowedRoles = [];
        foreach ($roles as $role) {
            // Si le rôle contient une virgule, le diviser
            if (strpos($role, ',') !== false) {
                $allowedRoles = array_merge($allowedRoles, explode(',', $role));
            } else {
                $allowedRoles[] = $role;
            }
        }

        // Nettoyer les espaces
        $allowedRoles = array_map('trim', $allowedRoles);

        if ($allowedRoles && !in_array($user->role, $allowedRoles, true)) {
            return response()->json([
                'message' => 'Forbidden.',
                'errors' => [
                    'role' => ['You do not have permission to access this resource.'],
                ],
            ], 403);
        }

        return $next($request);
    }
}







