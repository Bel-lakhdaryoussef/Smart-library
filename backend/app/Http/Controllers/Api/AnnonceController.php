<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Annonce;
use App\Models\AuditLog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

class AnnonceController extends Controller
{
    /**
     * Récupérer toutes les annonces (pour les étudiants)
     */
    public function index(Request $request): JsonResponse
    {
        try {
            $user = $request->user();
            $filiere = $user->filiere ?? null;

            // Clé de cache basée sur la filière
            $cacheKey = 'annonces_' . ($filiere ?? 'all');

            $annonces = Cache::remember($cacheKey, 300, function () use ($filiere) {
                $query = Annonce::with('prof:id,name,email')
                    ->where('publie', true)
                    ->where(function ($q) {
                        $q->whereNull('date_expiration')
                          ->orWhere('date_expiration', '>', now());
                    })
                    ->orderBy('date_publication', 'desc');

                // Filtrer par filière si l'utilisateur a une filière
                if ($filiere) {
                    $query->where(function ($q) use ($filiere) {
                        $q->where('filiere', 'TOUS')
                            ->orWhere('filiere', $filiere);
                    });
                }

                return $query->get();
            });

            return response()->json($annonces);
        } catch (\Exception $e) {
            \Log::error('Erreur lors de la récupération des annonces: ' . $e->getMessage());
            return response()->json([
                'message' => 'Problème de récupération.',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Récupérer les annonces du professeur connecté
     */
    public function mesAnnonces(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->role !== 'prof') {
            return response()->json([
                'message' => 'Forbidden.',
                'errors' => [
                    'role' => ['Seuls les professeurs peuvent accéder à leurs annonces.'],
                ],
            ], 403);
        }

        $annonces = Annonce::where('prof_id', $user->id)
            ->orderBy('date_publication', 'desc')
            ->get();

        return response()->json($annonces);
    }

    /**
     * Créer une nouvelle annonce
     */
    public function store(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->role !== 'prof') {
            return response()->json([
                'message' => 'Forbidden.',
                'errors' => [
                    'role' => ['Seuls les professeurs peuvent créer des annonces.'],
                ],
            ], 403);
        }

        $validated = $request->validate([
            'titre' => ['required', 'string', 'max:255'],
            'contenu' => ['required', 'string'],
            'filiere' => ['required', 'in:IL,ADIA,TOUS'],
            'publie' => ['sometimes', 'boolean'],
            'duree_affichage_jours' => ['nullable', 'integer', 'min:1', 'max:365'],
        ]);

        $dureeJours = isset($validated['duree_affichage_jours']) ? (int) $validated['duree_affichage_jours'] : 7; // Par défaut 7 jours
        $dateExpiration = now()->addDays($dureeJours);

        $annonce = Annonce::create([
            'prof_id' => $user->id,
            'titre' => $validated['titre'],
            'contenu' => $validated['contenu'],
            'filiere' => $validated['filiere'],
            'publie' => $validated['publie'] ?? true,
            'date_publication' => now(),
            'duree_affichage_jours' => $dureeJours,
            'date_expiration' => $dateExpiration,
        ]);

        // Invalider le cache des annonces
        $this->clearAnnoncesCache();

        // Log de l'action
        AuditLog::create([
            'admin_id' => $user->id,
            'action' => 'annonce_create',
            'target_type' => 'annonce',
            'target_id' => $annonce->id,
            'metadata' => [
                'titre' => $annonce->titre,
                'filiere' => $annonce->filiere,
            ],
        ]);

        return response()->json([
            'message' => 'Annonce publiée.',
            'data' => $annonce->load('prof:id,name,email'),
        ], 201);
    }

    /**
     * Mettre à jour une annonce
     */
    public function update(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $annonce = Annonce::findOrFail($id);

        if ($user->role !== 'prof' || $annonce->prof_id !== $user->id) {
            return response()->json([
                'message' => 'Forbidden.',
                'errors' => [
                    'role' => ['Vous ne pouvez modifier que vos propres annonces.'],
                ],
            ], 403);
        }

        $validated = $request->validate([
            'titre' => ['sometimes', 'string', 'max:255'],
            'contenu' => ['sometimes', 'string'],
            'filiere' => ['sometimes', 'in:IL,ADIA,TOUS'],
            'publie' => ['sometimes', 'boolean'],
            'duree_affichage_jours' => ['sometimes', 'integer', 'min:1', 'max:365'],
        ]);

        // Si la durée d'affichage est modifiée, recalculer la date d'expiration
        if (isset($validated['duree_affichage_jours'])) {
            $dureeJours = (int) $validated['duree_affichage_jours'];
            $datePublication = $annonce->date_publication ?? now();
            $validated['date_expiration'] = $datePublication->copy()->addDays($dureeJours);
        }

        $annonce->update($validated);

        // Invalider le cache des annonces
        $this->clearAnnoncesCache();

        // Log de l'action
        AuditLog::create([
            'admin_id' => $user->id,
            'action' => 'annonce_update',
            'target_type' => 'annonce',
            'target_id' => $annonce->id,
            'metadata' => [
                'titre' => $annonce->titre,
            ],
        ]);

        return response()->json([
            'message' => 'Annonce modifiée.',
            'data' => $annonce->load('prof:id,name,email'),
        ]);
    }

    /**
     * Supprimer une annonce
     */
    public function destroy(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $annonce = Annonce::findOrFail($id);

        if ($user->role !== 'prof' || $annonce->prof_id !== $user->id) {
            return response()->json([
                'message' => 'Forbidden.',
                'errors' => [
                    'role' => ['Vous ne pouvez supprimer que vos propres annonces.'],
                ],
            ], 403);
        }

        $annonceId = $annonce->id;
        $annonce->delete();

        // Invalider le cache des annonces
        $this->clearAnnoncesCache();

        // Log de l'action
        AuditLog::create([
            'admin_id' => $user->id,
            'action' => 'annonce_delete',
            'target_type' => 'annonce',
            'target_id' => $annonceId,
            'metadata' => [
                'titre' => $annonce->titre,
            ],
        ]);

        return response()->json([
            'message' => 'Annonce supprimée.',
        ]);
    }

    /**
     * Invalider le cache des annonces
     */
    private function clearAnnoncesCache(): void
    {
        Cache::forget('annonces_IL');
        Cache::forget('annonces_ADIA');
        Cache::forget('annonces_all');
    }
}

