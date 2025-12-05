<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Symfony\Component\HttpFoundation\Response;

class CheckMaintenanceMode
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $maintenanceMode = Cache::get('admin_maintenance_mode', false);
        
        // Si le mode maintenance est activé
        if ($maintenanceMode) {
            $user = $request->user();
            
            // Les admins peuvent toujours accéder
            if ($user && $user->role === 'admin') {
                return $next($request);
            }
            
            // Autoriser l'accès à l'endpoint de vérification du statut de maintenance
            if ($request->routeIs('*maintenance/status') || $request->path() === 'api/v1/maintenance/status') {
                return $next($request);
            }
            
            // Bloquer l'accès pour tous les autres utilisateurs (étudiants, profs, bibliothécaires)
            return response()->json([
                'message' => 'La plateforme est actuellement en maintenance.',
                'error' => 'MAINTENANCE_MODE',
                'maintenance' => true,
            ], 503); // 503 Service Unavailable
        }
        
        return $next($request);
    }
}

