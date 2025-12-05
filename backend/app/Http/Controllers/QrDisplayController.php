<?php

namespace App\Http\Controllers;

use App\Models\Emprunt;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class QrDisplayController extends Controller
{
    /**
     * Affiche les informations de réservation de manière structurée
     * Route publique accessible via QR code
     */
    public function show(Request $request)
    {
        // Récupérer les paramètres depuis l'URL ou le JSON du QR code
        $empruntId = $request->get('id');
        $token = $request->get('token');
        $qrData = $request->get('data');

        // Si on a des données JSON dans l'URL (encodées)
        if ($qrData) {
            try {
                $decoded = json_decode(urldecode($qrData), true);
                if ($decoded && isset($decoded['emprunt_id'])) {
                    $empruntId = $decoded['emprunt_id'];
                    $token = $decoded['token'] ?? null;
                }
            } catch (\Exception $e) {
                // Ignorer si le décodage échoue
            }
        }

        if (!$empruntId) {
            return view('qr.error', [
                'message' => 'QR code invalide : identifiant manquant'
            ]);
        }

        // Récupérer l'emprunt avec ses relations
        $emprunt = Emprunt::with(['etudiant', 'livre'])->find($empruntId);

        if (!$emprunt) {
            return view('qr.error', [
                'message' => 'Réservation introuvable'
            ]);
        }

        // Vérifier le token si fourni
        if ($token && $emprunt->reservation_token) {
            if (Hash::check($token, $emprunt->reservation_token) || 
                hash_equals($emprunt->reservation_token, hash('sha256', $token))) {
                // Token valide
            } else {
                return view('qr.error', [
                    'message' => 'QR code invalide : token incorrect'
                ]);
            }
        }

        // Préparer les données pour l'affichage
        $data = [
            'emprunt' => $emprunt,
            'qr_data_json' => json_encode([
                'type' => 'reservation',
                'emprunt_id' => $emprunt->id,
                'token' => $token ?? '',
                'etudiant' => [
                    'id' => $emprunt->etudiant_id,
                    'nom' => $emprunt->etudiant?->name,
                    'email' => $emprunt->etudiant?->email,
                ],
                'livre' => [
                    'id' => $emprunt->livre_id,
                    'titre' => $emprunt->livre?->titre,
                    'auteur' => $emprunt->livre?->auteur,
                    'isbn' => $emprunt->livre?->isbn,
                ],
                'date_emprunt' => $emprunt->date_emprunt?->toDateString(),
                'date_retour_prevue' => $emprunt->date_retour_prevue?->toDateString(),
                'timestamp' => now()->toIso8601String(),
            ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT),
        ];

        return view('qr.reservation', $data);
    }
}

