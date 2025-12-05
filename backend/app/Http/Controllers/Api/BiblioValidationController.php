<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Emprunt;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class BiblioValidationController extends Controller
{
    /**
     * Valider un emprunt via un QR code scanné par le bibliothécaire.
     */
    public function validerEmpruntViaQr(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->role !== 'bibliothecaire') {
            return response()->json([
                'message' => 'Accès refusé.',
                'errors' => [
                    'role' => ['Seuls les bibliothécaires peuvent valider les emprunts.'],
                ],
            ], 403);
        }

        $validated = $request->validate([
            'qr_data' => ['required', 'string'],
        ]);

        try {
            $qrData = json_decode($validated['qr_data'], true, 512, JSON_THROW_ON_ERROR);
        } catch (\JsonException $e) {
            return response()->json([
                'message' => 'QR code invalide.',
                'errors' => [
                    'qr_data' => ['Le format du QR code est invalide (JSON attendu).'],
                ],
            ], 422);
        }

        if (($qrData['type'] ?? null) !== 'reservation') {
            return response()->json([
                'message' => 'Type de QR code invalide.',
                'errors' => [
                    'qr_data' => ['Ce QR code ne correspond pas à une réservation.'],
                ],
            ], 422);
        }

        if (!isset($qrData['emprunt_id'], $qrData['token'])) {
            return response()->json([
                'message' => 'QR code incomplet.',
                'errors' => [
                    'qr_data' => ['Le QR code doit contenir \"emprunt_id\" et \"token\".'],
                ],
            ], 422);
        }

        $emprunt = Emprunt::with(['etudiant', 'livre'])->find($qrData['emprunt_id']);

        if (!$emprunt) {
            return response()->json([
                'message' => 'Emprunt introuvable.',
                'errors' => [
                    'qr_data' => ['Aucun emprunt ne correspond à cet identifiant.'],
                ],
            ], 404);
        }

        if (!$emprunt->reservation_token || $emprunt->reservation_token !== hash('sha256', $qrData['token'])) {
            return response()->json([
                'message' => 'Token invalide.',
                'errors' => [
                    'qr_data' => ['Le token fourni ne correspond pas à cet emprunt.'],
                ],
            ], 403);
        }

        if ($emprunt->statut !== Emprunt::STATUT_EN_ATTENTE_VALIDATION) {
            return response()->json([
                'message' => 'Statut incompatible.',
                'errors' => [
                    'emprunt' => ['Seuls les emprunts \"en_attente_validation\" peuvent être validés.'],
                ],
                'data' => [
                    'statut_actuel' => $emprunt->statut,
                ],
            ], 422);
        }

        if (isset($qrData['etudiant']['id']) && (int)$qrData['etudiant']['id'] !== $emprunt->etudiant_id) {
            return response()->json([
                'message' => 'Informations étudiant invalides.',
                'errors' => [
                    'qr_data' => ['L\'étudiant du QR code ne correspond pas à l\'emprunt.'],
                ],
            ], 422);
        }

        if (isset($qrData['livre']['id']) && (int)$qrData['livre']['id'] !== $emprunt->livre_id) {
            return response()->json([
                'message' => 'Informations livre invalides.',
                'errors' => [
                    'qr_data' => ['Le livre du QR code ne correspond pas à l\'emprunt.'],
                ],
            ], 422);
        }

        DB::transaction(function () use ($emprunt, $user): void {
            $emprunt->update([
                'statut' => Emprunt::STATUT_VALIDE,
            ]);

            AuditLog::create([
                'admin_id' => $user->id,
                'action' => 'valider-emprunt-via-qr',
                'target_type' => 'emprunt',
                'target_id' => $emprunt->id,
                'metadata' => [
                    'livre_id' => $emprunt->livre_id,
                    'etudiant_id' => $emprunt->etudiant_id,
                    'statut_avant' => Emprunt::STATUT_EN_ATTENTE_VALIDATION,
                    'statut_apres' => Emprunt::STATUT_VALIDE,
                    'validated_at' => now()->toIso8601String(),
                ],
            ]);
        });

        $emprunt->refresh()->load(['etudiant', 'livre']);

        return response()->json([
            'message' => 'Emprunt validé.',
            'data' => [
                'emprunt' => $emprunt,
                'valide' => true,
                'validated_by' => [
                    'id' => $user->id,
                    'name' => $user->name,
                ],
                'validated_at' => now()->toIso8601String(),
            ],
        ]);
    }
}



