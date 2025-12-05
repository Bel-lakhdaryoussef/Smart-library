<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use App\Models\Emprunt;
use App\Models\Livre;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Carbon\CarbonImmutable;
use App\Services\QrCodeService;
use Dompdf\Dompdf;

class EmpruntController extends Controller
{
    private const DUREE_EMPRUNT_JOURS = 14;

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $query = Emprunt::with(['livre'])
            ->where('etudiant_id', $user->id)
            ->orderByDesc('date_emprunt');

        $emprunts = $query->paginate($request->integer('per_page', 20));

        return response()->json($emprunts);
    }

    public function reserve(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->role !== 'etudiant') {
            return response()->json([
                'message' => 'Forbidden.',
                'errors' => [
                    'role' => ['Seuls les étudiants peuvent réserver un livre.'],
                ],
            ], 403);
        }

        $validated = $request->validate([
            'livre_id' => ['required', 'integer', 'exists:livres,id'],
        ]);

        // Règle métier : un étudiant ne peut avoir qu'une seule réservation/emprunt actif
        // pour un même livre. Les autres livres restent réservables.
        $hasActiveReservationForBook = Emprunt::where('etudiant_id', $user->id)
            ->where('livre_id', $validated['livre_id'])
            ->whereIn('statut', [
                Emprunt::STATUT_EN_ATTENTE_VALIDATION,
                Emprunt::STATUT_VALIDE,
                Emprunt::STATUT_EN_COURS,
                Emprunt::STATUT_RETARD,
                Emprunt::STATUT_EN_ATTENTE_RETOUR,
            ])
            ->exists();

        if ($hasActiveReservationForBook) {
            return response()->json([
                'message' => 'Vous avez déjà une réservation active pour ce livre.',
                'error' => 'Vous avez déjà une réservation active pour ce livre',
            ], 422);
        }

        $livre = Livre::lockForUpdate()->findOrFail($validated['livre_id']);

        if ($livre->quantite <= 0) {
            return response()->json([
                'message' => 'Quantité insuffisante.',
                'errors' => [
                    'livre_id' => ['Ce livre n\'est plus disponible.'],
                ],
            ], 422);
        }

        // Générer un token unique pour la réservation AVANT la transaction
        $reservationToken = Str::random(32);
        
        $emprunt = DB::transaction(function () use ($livre, $user, $reservationToken): Emprunt {
            $livre->decrement('quantite');

            $dateEmprunt = CarbonImmutable::today();
            $dateRetourPrevue = $dateEmprunt->addDays(self::DUREE_EMPRUNT_JOURS);

            $emprunt = Emprunt::create([
                'etudiant_id' => $user->id,
                'livre_id' => $livre->id,
                'date_emprunt' => $dateEmprunt,
                'date_retour_prevue' => $dateRetourPrevue,
                'statut' => Emprunt::STATUT_EN_ATTENTE_VALIDATION,
                'reservation_token' => hash('sha256', $reservationToken),
            ]);

            return $emprunt;
        });

        // Recharger l'emprunt
        $emprunt->refresh();
        
        // Générer le QR code APRÈS la transaction pour éviter les timeouts
        // et permettre une meilleure gestion des erreurs
        try {
            $this->genererQrCode($emprunt, $reservationToken);
            $emprunt->refresh(); // Recharger pour avoir le qr_code_path
        } catch (\Exception $e) {
            \Log::error("Erreur génération QR code (non bloquant): " . $e->getMessage());
            // Ne pas bloquer la création de l'emprunt si le QR code échoue
        }
        
        // Préparer la réponse avec l'URL du QR code et toutes les informations
        $emprunt->load(['livre', 'etudiant']);
        $responseData = $emprunt->toArray();
        $responseData['qr_code_url'] = $emprunt->qr_code_path 
            ? Storage::disk('public')->url($emprunt->qr_code_path)
            : null;
        $responseData['qr_code_available'] = !empty($emprunt->qr_code_path);
        
        // Générer le payload JSON pour le QR code (même si l'image PNG n'est pas disponible)
        // Cela permet au frontend de générer le QR code immédiatement
        $qrPayload = [
            'type' => 'reservation',
            'emprunt_id' => $emprunt->id,
            'token' => $reservationToken, // Token original (non hashé)
            'etudiant' => [
                'id' => $emprunt->etudiant_id,
                'nom' => $emprunt->etudiant->name,
                'email' => $emprunt->etudiant->email,
            ],
            'livre' => [
                'id' => $emprunt->livre_id,
                'titre' => $emprunt->livre->titre,
                'auteur' => $emprunt->livre->auteur,
                'isbn' => $emprunt->livre->isbn,
            ],
            'date_emprunt' => $emprunt->date_emprunt->toDateString(),
            'date_retour_prevue' => $emprunt->date_retour_prevue->toDateString(),
            'timestamp' => now()->toIso8601String(),
        ];
        $responseData['qr_data'] = json_encode($qrPayload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        
        // Ajouter un message informatif sur le QR code
        $responseData['qr_code_info'] = [
            'message' => 'Le QR code contient toutes les informations de votre réservation',
            'contenu' => [
                'Informations étudiant' => $emprunt->etudiant->name . ' (' . $emprunt->etudiant->email . ')',
                'Informations livre' => $emprunt->livre->titre . ' - ' . $emprunt->livre->auteur . ' (ISBN: ' . $emprunt->livre->isbn . ')',
                'Dates' => 'Emprunt: ' . $emprunt->date_emprunt->toDateString() . ' | Retour prévu: ' . $emprunt->date_retour_prevue->toDateString(),
            ],
        ];
        
        return response()->json([
            'message' => 'Réservation effectuée. QR code généré.',
            'data' => $responseData,
        ], 201);
    }

    /**
     * Génère le format hybride pour le QR code (texte lisible + JSON)
     * 
     * @param Emprunt $emprunt
     * @param string $token Token non hashé
     * @return array ['json' => string, 'readable' => string, 'hybrid' => string]
     */
    private function genererFormatQrCode(Emprunt $emprunt, string $token): array
    {
        // S'assurer que les relations sont chargées
        $emprunt->load(['etudiant', 'livre']);
        
        // Données JSON pour la validation automatique
        $qrData = [
            'type' => 'reservation',
            'emprunt_id' => $emprunt->id,
            'token' => $token,
            'etudiant' => [
                'id' => $emprunt->etudiant_id,
                'nom' => $emprunt->etudiant->name,
                'email' => $emprunt->etudiant->email,
            ],
            'livre' => [
                'id' => $emprunt->livre_id,
                'titre' => $emprunt->livre->titre,
                'auteur' => $emprunt->livre->auteur,
                'isbn' => $emprunt->livre->isbn,
            ],
            'date_emprunt' => $emprunt->date_emprunt->toDateString(),
            'date_retour_prevue' => $emprunt->date_retour_prevue->toDateString(),
            'timestamp' => now()->toIso8601String(),
        ];
        
        $jsonData = json_encode($qrData, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        
        // Format texte lisible pour les humains
        $readableText = "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n";
        $readableText .= "📚 RÉSERVATION BIBLIOTHÈQUE\n";
        $readableText .= "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n";
        $readableText .= "👤 ÉTUDIANT\n";
        $readableText .= "Nom: {$emprunt->etudiant->name}\n";
        $readableText .= "Email: {$emprunt->etudiant->email}\n\n";
        $readableText .= "📚 LIVRE\n";
        $readableText .= "Titre: {$emprunt->livre->titre}\n";
        $readableText .= "Auteur: {$emprunt->livre->auteur}\n";
        $readableText .= "ISBN: {$emprunt->livre->isbn}\n\n";
        $readableText .= "📅 DATES\n";
        $readableText .= "Emprunt: {$emprunt->date_emprunt->toDateString()}\n";
        $readableText .= "Retour prévu: {$emprunt->date_retour_prevue->toDateString()}\n\n";
        $readableText .= "🆔 ID Emprunt: #{$emprunt->id}\n\n";
        $readableText .= "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n";
        $readableText .= "JSON_DATA_START\n";
        $readableText .= $jsonData;
        $readableText .= "\nJSON_DATA_END";
        
        return [
            'json' => $jsonData,
            'readable' => $readableText,
            'hybrid' => $readableText, // Format hybride (texte + JSON)
            'data' => $qrData, // Données structurées
        ];
    }

    /**
     * Génère un QR code pour l'emprunt
     * 
     * Le QR code contient toutes les informations nécessaires pour la validation :
     * - type: "reservation"
     * - emprunt_id: ID de l'emprunt
     * - token: Token de sécurité (non hashé, sera hashé lors de la validation)
     * - Informations étudiant et livre
     * - Dates d'emprunt et retour prévu
     */
    private function genererQrCode(Emprunt $emprunt, string $token): void
    {
        try {
            // S'assurer que les relations sont chargées
            $emprunt->load(['etudiant', 'livre']);

            // Vérifier que les relations existent
            if (!$emprunt->etudiant || !$emprunt->livre) {
                \Log::error("Impossible de générer le QR code : relations manquantes pour l'emprunt {$emprunt->id}");
                return;
            }

            // Données à encoder dans le QR code - Format JSON structuré et optimisé pour le scan
            $qrData = [
                'v' => '1.0', // Version du format
                'type' => 'library_reservation',
                'emprunt_id' => $emprunt->id,
                'token' => $token, // Token non hashé (sera hashé lors de la validation)
                'etudiant' => [
                    'id' => $emprunt->etudiant_id,
                    'nom' => $emprunt->etudiant->name,
                    'email' => $emprunt->etudiant->email,
                ],
                'livre' => [
                    'id' => $emprunt->livre_id,
                    'titre' => $emprunt->livre->titre,
                    'auteur' => $emprunt->livre->auteur,
                    'isbn' => $emprunt->livre->isbn,
                ],
                'dates' => [
                    'emprunt' => $emprunt->date_emprunt->toDateString(),
                    'retour_prevue' => $emprunt->date_retour_prevue->toDateString(),
                ],
                'timestamp' => now()->toIso8601String(),
            ];

            // Encoder en JSON compact pour le QR code (sans espaces pour optimiser la taille)
            $jsonData = json_encode($qrData, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
            
            // Format hybride : texte lisible pour les humains + JSON structuré pour la validation
            $readableText = "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n";
            $readableText .= "📚 RÉSERVATION BIBLIOTHÈQUE\n";
            $readableText .= "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n\n";
            $readableText .= "👤 ÉTUDIANT\n";
            $readableText .= "Nom: {$emprunt->etudiant->name}\n";
            $readableText .= "Email: {$emprunt->etudiant->email}\n\n";
            $readableText .= "📚 LIVRE\n";
            $readableText .= "Titre: {$emprunt->livre->titre}\n";
            $readableText .= "Auteur: {$emprunt->livre->auteur}\n";
            $readableText .= "ISBN: {$emprunt->livre->isbn}\n\n";
            $readableText .= "📅 DATES\n";
            $readableText .= "Emprunt: {$emprunt->date_emprunt->toDateString()}\n";
            $readableText .= "Retour prévu: {$emprunt->date_retour_prevue->toDateString()}\n\n";
            $readableText .= "🆔 ID Emprunt: #{$emprunt->id}\n\n";
            $readableText .= "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n";
            $readableText .= "JSON_DATA_START\n";
            $readableText .= $jsonData;
            $readableText .= "\nJSON_DATA_END";
            
            // Utiliser le format hybride pour le QR code (texte lisible + JSON)
            $qrDataForEncoding = $readableText;
            
            if ($jsonData === false) {
                \Log::error("Erreur lors de l'encodage JSON pour le QR code de l'emprunt {$emprunt->id}");
                return;
            }

            // Générer l'URL du QR code via API externe
            // Utiliser le format hybride (texte lisible + JSON) pour l'affichage
            // Mais garder le JSON pur pour la validation côté backend
            $qrUrl = QrCodeService::generateQrCodeUrl($qrDataForEncoding);
            
            \Log::info("Génération QR code pour emprunt {$emprunt->id}, URL: " . substr($qrUrl, 0, 150));
            \Log::debug("Données QR code (emprunt {$emprunt->id}): " . substr($jsonData, 0, 200));
            
            // Chemin de sauvegarde du QR code
            $qrPath = "qr_codes/emprunt_{$emprunt->id}_" . time() . ".png";
            
            // S'assurer que le dossier existe
            $qrDir = dirname($qrPath);
            if (!Storage::disk('public')->exists($qrDir)) {
                Storage::disk('public')->makeDirectory($qrDir, 0755, true);
            }
            
            // Télécharger et sauvegarder le QR code
            $saved = QrCodeService::downloadAndSaveQrCode($qrUrl, $qrPath);

            if ($saved) {
                // Supprimer l'ancien QR code s'il existe
                if ($emprunt->qr_code_path && Storage::disk('public')->exists($emprunt->qr_code_path)) {
                    try {
                        Storage::disk('public')->delete($emprunt->qr_code_path);
                    } catch (\Exception $e) {
                        \Log::warning("Impossible de supprimer l'ancien QR code: " . $e->getMessage());
                    }
                }

                // Mettre à jour l'emprunt avec le chemin du QR code
                $emprunt->update([
                    'qr_code_path' => $qrPath,
                    'qr_generated_at' => now(),
                ]);
                
                \Log::info("QR code généré avec succès pour l'emprunt {$emprunt->id} à {$qrPath}");
            } else {
                \Log::warning("Échec de la génération du QR code pour l'emprunt {$emprunt->id}. URL: {$qrUrl}");
                
                // Essayer une deuxième fois après un court délai
                sleep(2);
                $saved = QrCodeService::downloadAndSaveQrCode($qrUrl, $qrPath);
                
                if ($saved) {
                    if ($emprunt->qr_code_path && Storage::disk('public')->exists($emprunt->qr_code_path)) {
                        try {
                            Storage::disk('public')->delete($emprunt->qr_code_path);
                        } catch (\Exception $e) {
                            // Ignorer
                        }
                    }
                    
                    $emprunt->update([
                        'qr_code_path' => $qrPath,
                        'qr_generated_at' => now(),
                    ]);
                    \Log::info("QR code généré avec succès au deuxième essai pour l'emprunt {$emprunt->id}");
                } else {
                    \Log::error("Échec définitif de la génération du QR code pour l'emprunt {$emprunt->id}");
                    $emprunt->update([
                        'qr_generated_at' => now(),
                    ]);
                }
            }
        } catch (\Exception $e) {
            \Log::error("Erreur lors de la génération du QR code (emprunt {$emprunt->id}): " . $e->getMessage());
            \Log::error("Stack trace: " . $e->getTraceAsString());
            
            // Mettre à jour la date de génération même en cas d'erreur
            $emprunt->update([
                'qr_generated_at' => now(),
            ]);
        }
    }

    /**
     * Télécharger le QR code de réservation en format PDF (pour l'étudiant)
     * Le PDF contient le QR code, les informations de réservation et le JSON
     */
    public function downloadQrCode(Request $request, int $id): \Illuminate\Http\Response|\Illuminate\Http\JsonResponse
    {
        $user = $request->user();

        $emprunt = Emprunt::with(['livre', 'etudiant'])
            ->where('id', $id)
            ->where('etudiant_id', $user->id)
            ->firstOrFail();

        // Si le QR code n'existe pas, le générer
        if (!$emprunt->qr_code_path || !Storage::disk('public')->exists($emprunt->qr_code_path)) {
            // Générer un nouveau token et créer le QR code
            $newToken = Str::random(32);
            $emprunt->update([
                'reservation_token' => hash('sha256', $newToken),
            ]);
            $this->genererQrCode($emprunt, $newToken);
            $emprunt->refresh();
            
            // Si toujours pas de QR code après génération, retourner une erreur
            if (!$emprunt->qr_code_path || !Storage::disk('public')->exists($emprunt->qr_code_path)) {
                return response()->json([
                    'message' => 'Impossible de générer le QR code.',
                    'errors' => [
                        'qr_code' => ['Le QR code n\'a pas pu être généré. Veuillez réessayer.'],
                    ],
                ], 500);
            }
        }

        try {
            // S'assurer que les relations sont chargées
            $emprunt->load(['etudiant', 'livre']);
            
            if (!$emprunt->etudiant || !$emprunt->livre) {
                \Log::error("Relations manquantes pour l'emprunt {$emprunt->id}");
                return response()->json([
                    'message' => 'Données incomplètes pour générer le PDF.',
                    'errors' => ['emprunt' => ['Les informations de l\'emprunt sont incomplètes.']],
                ], 500);
            }

            // Préparer les données pour le PDF
            $qrCodePath = Storage::disk('public')->path($emprunt->qr_code_path);
            
            // Convertir le chemin en base64 pour l'inclure dans le PDF
            $qrCodeBase64 = null;
            if (file_exists($qrCodePath)) {
                $qrCodeContent = file_get_contents($qrCodePath);
                $qrCodeBase64 = 'data:image/png;base64,' . base64_encode($qrCodeContent);
            } else {
                \Log::warning("QR code file not found: {$qrCodePath}");
            }

            // Préparer les données JSON pour affichage dans le PDF
            $qrData = [
                'v' => '1.0',
                'type' => 'library_reservation',
                'emprunt_id' => $emprunt->id,
                'etudiant' => [
                    'id' => $emprunt->etudiant_id,
                    'nom' => $emprunt->etudiant->name,
                    'email' => $emprunt->etudiant->email,
                ],
                'livre' => [
                    'id' => $emprunt->livre_id,
                    'titre' => $emprunt->livre->titre,
                    'auteur' => $emprunt->livre->auteur,
                    'isbn' => $emprunt->livre->isbn,
                ],
                'dates' => [
                    'emprunt' => $emprunt->date_emprunt->toDateString(),
                    'retour_prevue' => $emprunt->date_retour_prevue->toDateString(),
                ],
                'timestamp' => $emprunt->qr_generated_at?->toIso8601String() ?? now()->toIso8601String(),
            ];
            $jsonData = json_encode($qrData, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

            // Vérifier si GD est disponible
            if (!extension_loaded('gd')) {
                \Log::error("Extension GD n'est pas chargée");
                return response()->json([
                    'message' => 'Extension PHP GD requise pour générer le PDF avec images.',
                    'errors' => ['gd' => ['L\'extension GD doit être activée dans php.ini']],
                ], 500);
            }
            
            // Générer le PDF avec gestion d'erreur
            // Dompdf v3 - créer l'instance puis configurer les options
            $dompdf = new Dompdf();
            
            // Configurer les options via set() qui accepte un tableau
            $dompdf->getOptions()->set([
                'isRemoteEnabled' => true,
                'isHtml5ParserEnabled' => true,
                'defaultFont' => 'DejaVu Sans',
                'isPhpEnabled' => true,
                'chroot' => base_path(),
            ]);
            
            // Rendre la vue Blade
            $html = view('pdf.reservation', [
                'emprunt' => $emprunt,
                'qrCodePath' => $qrCodeBase64, // Contient déjà le data URI base64
                'jsonData' => $jsonData,
            ])->render();
            
            $dompdf->loadHtml($html);
            $dompdf->setPaper('A4', 'portrait');
            
            // Rendre le PDF avec gestion d'erreur spécifique pour GD
            try {
                $dompdf->render();
            } catch (\Exception $renderException) {
                \Log::error("Erreur lors du rendu PDF: " . $renderException->getMessage());
                
                // Si l'erreur est liée à GD, essayer sans l'image
                if (strpos($renderException->getMessage(), 'GD') !== false) {
                    \Log::warning("Tentative de génération PDF sans image QR code");
                    $html = view('pdf.reservation', [
                        'emprunt' => $emprunt,
                        'qrCodePath' => null, // Pas d'image
                        'jsonData' => $jsonData,
                    ])->render();
                    
                    $dompdf->loadHtml($html);
                    $dompdf->render();
                } else {
                    throw $renderException;
                }
            }

            // Retourner le PDF en téléchargement avec les headers appropriés
            $filename = "reservation_emprunt_{$emprunt->id}_" . now()->format('Y-m-d') . ".pdf";
            
            // Encoder le nom de fichier pour l'URL (RFC 5987)
            $encodedFilename = rawurlencode($filename);
            
            // Générer le contenu PDF
            $pdfContent = $dompdf->output();
            
            if (empty($pdfContent)) {
                \Log::error("PDF content is empty for emprunt {$emprunt->id}");
                return response()->json([
                    'message' => 'Erreur lors de la génération du PDF.',
                    'errors' => ['pdf' => ['Le contenu du PDF est vide.']],
                ], 500);
            }
            
            return response($pdfContent, 200, [
                'Content-Type' => 'application/pdf',
                'Content-Disposition' => 'attachment; filename="' . $filename . '"; filename*=UTF-8\'\'' . $encodedFilename,
                'Content-Length' => strlen($pdfContent),
                'Cache-Control' => 'no-cache, no-store, must-revalidate',
                'Pragma' => 'no-cache',
                'Expires' => '0',
            ]);
            
        } catch (\Exception $e) {
            \Log::error("Erreur lors de la génération du PDF pour l'emprunt {$emprunt->id}: " . $e->getMessage());
            \Log::error("Stack trace: " . $e->getTraceAsString());
            
            return response()->json([
                'message' => 'Erreur lors de la génération du PDF.',
                'errors' => ['pdf' => [$e->getMessage()]],
            ], 500);
        }
    }

    /**
     * Obtenir les informations du QR code (pour affichage)
     */
    public function getQrCodeInfo(Request $request, int $id): JsonResponse
    {
        $user = $request->user();

        $emprunt = Emprunt::with(['livre', 'etudiant'])
            ->where('id', $id)
            ->where('etudiant_id', $user->id)
            ->firstOrFail();

        // IMPORTANT: Ne JAMAIS régénérer le token ici car cela invaliderait tous les QR codes existants !
        // Le token est hashé en base et on ne peut pas le récupérer.
        // Si on a besoin d'un nouveau QR code, il faut utiliser regenerateQrCode() explicitement.
        
        // Si on n'a pas de token du tout (cas rare : emprunt créé sans token), on en crée un nouveau
        $plainToken = null;
        if (!$emprunt->reservation_token) {
            $plainToken = Str::random(32);
            $emprunt->update([
                'reservation_token' => hash('sha256', $plainToken),
            ]);
            $emprunt->refresh();
            // Générer le QR code avec le nouveau token
            try {
                $this->genererQrCode($emprunt, $plainToken);
                $emprunt->refresh();
            } catch (\Exception $e) {
                \Log::error("Erreur génération QR code dans getQrCodeInfo: " . $e->getMessage());
            }
        }

        // Construire le payload avec les informations de l'emprunt
        // Si on a un token en clair (nouveau), l'inclure, sinon créer un payload sans token pour l'affichage
        $qrPayload = [
            'v' => '1.0', // Version du format
            'type' => 'library_reservation',
            'emprunt_id' => $emprunt->id,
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
            'dates' => [
                'emprunt' => optional($emprunt->date_emprunt)->toDateString(),
                'retour_prevue' => optional($emprunt->date_retour_prevue)->toDateString(),
            ],
            'timestamp' => now()->toIso8601String(),
        ];
        
        // Ajouter le token seulement si on l'a en clair (nouveau token)
        if ($plainToken) {
            $qrPayload['token'] = $plainToken;
        }

        $qrPayloadJson = json_encode($qrPayload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);

        return response()->json([
            'message' => 'Informations de réservation récupérées.',
            'data' => [
                'emprunt' => $emprunt,
                'qr_code_url' => $emprunt->qr_code_path 
                    ? Storage::disk('public')->url($emprunt->qr_code_path)
                    : null,
                'qr_code_available' => !empty($emprunt->qr_code_path) && Storage::disk('public')->exists($emprunt->qr_code_path),
                'qr_generated_at' => $emprunt->qr_generated_at,
                // Payload JSON brut pouvant être encodé en QR code côté frontend
                'qr_data' => $qrPayloadJson,
            ],
        ]);
    }
    
    /**
     * Régénérer le QR code pour un emprunt (si manquant)
     */
    public function regenerateQrCode(Request $request, int $id): JsonResponse
    {
        $user = $request->user();

        $emprunt = Emprunt::with(['livre', 'etudiant'])
            ->where('id', $id)
            ->where('etudiant_id', $user->id)
            ->firstOrFail();

        // Générer un nouveau token
        $newToken = Str::random(32);
        $emprunt->update([
            'reservation_token' => hash('sha256', $newToken),
        ]);

        // Régénérer le QR code
        $this->genererQrCode($emprunt, $newToken);
        $emprunt->refresh();

        return response()->json([
            'message' => 'QR code régénéré.',
            'data' => [
                'emprunt' => $emprunt,
                'qr_code_url' => $emprunt->qr_code_path 
                    ? Storage::disk('public')->url($emprunt->qr_code_path)
                    : null,
                'qr_code_available' => !empty($emprunt->qr_code_path) && Storage::disk('public')->exists($emprunt->qr_code_path),
            ],
        ]);
    }

    public function retour(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'emprunt_id' => ['required', 'integer', 'exists:emprunts,id'],
        ]);

        /** @var Emprunt $emprunt */
        $emprunt = Emprunt::where('id', $validated['emprunt_id'])
            ->where('etudiant_id', $user->id)
            ->firstOrFail();

        if (!in_array($emprunt->statut, [Emprunt::STATUT_EN_COURS, Emprunt::STATUT_RETARD], true)) {
            return response()->json([
                'message' => 'Retour non autorisé pour cet emprunt.',
                'errors' => [
                    'emprunt_id' => ['Cet emprunt ne peut pas être marqué en attente de retour.'],
                ],
            ], 422);
        }

        $emprunt->update([
            'statut' => Emprunt::STATUT_EN_ATTENTE_RETOUR,
        ]);

        return response()->json([
            'message' => 'Retour en attente de validation.',
            'data' => $emprunt,
        ]);
    }

    /**
     * Annuler une réservation (uniquement si en attente de validation)
     */
    public function annulerReservation(Request $request, int $id): JsonResponse
    {
        $user = $request->user();

        if ($user->role !== 'etudiant') {
            return response()->json([
                'message' => 'Forbidden.',
                'errors' => [
                    'role' => ['Seuls les étudiants peuvent annuler leurs réservations.'],
                ],
            ], 403);
        }

        /** @var Emprunt $emprunt */
        $emprunt = Emprunt::with('livre')
            ->where('id', $id)
            ->where('etudiant_id', $user->id)
            ->firstOrFail();

        // Vérifier que la réservation est en attente de validation
        if ($emprunt->statut !== Emprunt::STATUT_EN_ATTENTE_VALIDATION) {
            return response()->json([
                'message' => 'Annulation non autorisée.',
                'errors' => [
                    'emprunt' => ['Seules les réservations en attente de validation peuvent être annulées.'],
                ],
                'data' => [
                    'statut_actuel' => $emprunt->statut,
                ],
            ], 422);
        }

        DB::transaction(function () use ($emprunt, $user): void {
            // Remettre le livre en stock
            if ($emprunt->livre) {
                $emprunt->livre->increment('quantite');
            }

            // Supprimer le QR code s'il existe
            if ($emprunt->qr_code_path) {
                try {
                    Storage::disk('public')->delete($emprunt->qr_code_path);
                } catch (\Exception $e) {
                    \Log::warning("Impossible de supprimer le QR code pour l'emprunt {$emprunt->id}: " . $e->getMessage());
                }
            }

            // Logger l'annulation
            AuditLog::create([
                'admin_id' => $user->id,
                'action' => 'annuler-reservation',
                'target_type' => 'emprunt',
                'target_id' => $emprunt->id,
                'metadata' => [
                    'livre_id' => $emprunt->livre_id,
                    'etudiant_id' => $emprunt->etudiant_id,
                    'statut' => $emprunt->statut,
                    'annule_at' => now()->toIso8601String(),
                ],
            ]);

            // Supprimer l'emprunt
            $emprunt->delete();
        });

        return response()->json([
            'message' => 'Réservation annulée. Livre remis en stock.',
        ]);
    }
}







