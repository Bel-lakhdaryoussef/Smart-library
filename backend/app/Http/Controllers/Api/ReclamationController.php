<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Reclamation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReclamationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = Reclamation::query()->with('etudiant');

        if ($user->role === 'etudiant') {
            $query->where('etudiant_id', $user->id);
        }

        $reclamations = $query
            ->orderByDesc('created_at')
            ->paginate($request->integer('per_page', 20));

        return response()->json($reclamations);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->role !== 'etudiant') {
            return response()->json([
                'message' => 'Forbidden.',
                'errors' => [
                    'role' => ['Seuls les étudiants peuvent créer une réclamation.'],
                ],
            ], 403);
        }

        $validated = $request->validate([
            'sujet' => ['required', 'string', 'max:255'],
            'message' => ['required', 'string'],
        ]);

        $reclamation = Reclamation::create([
            'etudiant_id' => $user->id,
            'sujet' => $validated['sujet'],
            'message' => $validated['message'],
        ]);

        return response()->json([
            'message' => 'Réclamation envoyée.',
            'data' => $reclamation,
        ], 201);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $reclamation = Reclamation::findOrFail($id);

        // Vérifier que l'utilisateur est le propriétaire de la réclamation
        if ($reclamation->etudiant_id !== $user->id) {
            return response()->json([
                'message' => 'Forbidden.',
                'errors' => [
                    'authorization' => ['Vous n\'êtes pas autorisé à modifier cette réclamation.'],
                ],
            ], 403);
        }

        // Vérifier qu'il n'y a pas encore de réponse
        if ($reclamation->reponse) {
            return response()->json([
                'message' => 'Impossible de modifier.',
                'errors' => [
                    'reponse' => ['Vous ne pouvez pas modifier une réclamation qui a déjà reçu une réponse.'],
                ],
            ], 422);
        }

        $validated = $request->validate([
            'sujet' => ['required', 'string', 'max:255'],
            'message' => ['required', 'string'],
        ]);

        $reclamation->update([
            'sujet' => $validated['sujet'],
            'message' => $validated['message'],
        ]);

        return response()->json([
            'message' => 'Réclamation modifiée.',
            'data' => $reclamation,
        ]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $user = $request->user();
        $reclamation = Reclamation::findOrFail($id);

        // Vérifier que l'utilisateur est le propriétaire de la réclamation
        if ($reclamation->etudiant_id !== $user->id) {
            return response()->json([
                'message' => 'Forbidden.',
                'errors' => [
                    'authorization' => ['Vous n\'êtes pas autorisé à supprimer cette réclamation.'],
                ],
            ], 403);
        }

        // Vérifier qu'il n'y a pas encore de réponse
        if ($reclamation->reponse) {
            return response()->json([
                'message' => 'Impossible de supprimer.',
                'errors' => [
                    'reponse' => ['Vous ne pouvez pas supprimer une réclamation qui a déjà reçu une réponse.'],
                ],
            ], 422);
        }

        $reclamation->delete();

        return response()->json([
            'message' => 'Réclamation supprimée.',
        ]);
    }
}







