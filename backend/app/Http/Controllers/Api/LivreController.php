<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Livre\StoreLivreRequest;
use App\Http\Requests\Livre\UpdateLivreRequest;
use App\Models\AuditLog;
use App\Models\Emprunt;
use App\Models\Livre;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class LivreController extends Controller
{
    private const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100 MB

    /**
     * Invalider le cache des livres
     */
    private function clearLivresCache(): void
    {
        // Désactiver complètement le cache pour les livres pour éviter les problèmes
        // Invalider toutes les clés possibles
        try {
            // Essayer d'invalider toutes les clés de cache pour les livres
            // Utiliser un tag si disponible, sinon invalider manuellement
            for ($page = 1; $page <= 100; $page++) {
                Cache::forget('livres_index_' . md5('|' . $page));
                Cache::forget('livres_index_' . md5(null . '|' . $page));
                Cache::forget('livres_index_' . md5('' . '|' . $page));
            }
            
            // Flush complet du cache si le problème persiste (décommenter si nécessaire)
            // Cache::flush();
            
            \Log::info('Cache des livres invalidé');
        } catch (\Exception $e) {
            \Log::error('Erreur lors de l\'invalidation du cache: ' . $e->getMessage());
        }
    }

    public function index(Request $request): JsonResponse
    {
        // Si un paramètre t (timestamp) est présent, ignorer le cache
        $forceRefresh = $request->has('t');
        
        // Normaliser la valeur de recherche pour la clé de cache
        $search = $request->get('q');
        $search = $search === null ? '' : (string)$search;
        $page = $request->integer('page', 1);
        $key = 'livres_index_' . md5($search . '|' . $page);

        $query = Livre::query()->orderBy('id', 'desc'); // Trier par ID décroissant pour voir les nouveaux en premier

        if ($search) {
            $query->where(function ($q) use ($search): void {
                $q->where('titre', 'like', "%{$search}%")
                    ->orWhere('auteur', 'like', "%{$search}%")
                    ->orWhere('isbn', 'like', "%{$search}%");
            });
        }

        // Désactiver temporairement le cache pour diagnostiquer le problème
        // Toujours retourner les données fraîches
        $result = $query->paginate($request->integer('per_page', 20));
        
        // Si forceRefresh, invalider aussi le cache
        if ($forceRefresh) {
            $this->clearLivresCache();
        }

        return response()->json($result);
    }

    public function store(StoreLivreRequest $request): JsonResponse
    {
        $validated = $request->validated();
        
        // Convertir disponible_numerique en boolean si présent
        if (isset($validated['disponible_numerique'])) {
            $validated['disponible_numerique'] = filter_var($validated['disponible_numerique'], FILTER_VALIDATE_BOOLEAN);
        }
        
        // Nettoyer image_path : convertir chaîne vide en null
        if (isset($validated['image_path']) && $validated['image_path'] === '') {
            $validated['image_path'] = null;
        }
        
        // Nettoyer description : convertir chaîne vide en null
        if (isset($validated['description']) && $validated['description'] === '') {
            $validated['description'] = null;
        }
        
        $livre = Livre::create($validated);

        // Invalider le cache des livres (invalider toutes les pages possibles)
        $this->clearLivresCache();

        // Log de l'action
        AuditLog::create([
            'admin_id' => $request->user()->id,
            'action' => 'livre_create',
            'target_type' => 'livre',
            'target_id' => $livre->id,
            'metadata' => [
                'titre' => $livre->titre,
            ],
        ]);

        return response()->json([
            'message' => 'Livre ajouté.',
            'data' => $livre->fresh(),
            'id' => $livre->id,
        ], 201);
    }

    public function update(UpdateLivreRequest $request, int $id): JsonResponse
    {
        $livre = Livre::findOrFail($id);
        $validated = $request->validated();
        
        // Convertir disponible_numerique en boolean si présent
        if (isset($validated['disponible_numerique'])) {
            $validated['disponible_numerique'] = filter_var($validated['disponible_numerique'], FILTER_VALIDATE_BOOLEAN);
        }
        
        // Nettoyer image_path : convertir chaîne vide en null
        if (isset($validated['image_path']) && $validated['image_path'] === '') {
            $validated['image_path'] = null;
        }
        
        // Nettoyer description : convertir chaîne vide en null
        if (isset($validated['description']) && $validated['description'] === '') {
            $validated['description'] = null;
        }
        
        $livre->update($validated);

        // Invalider le cache des livres
        $this->clearLivresCache();

        // Log de l'action
        AuditLog::create([
            'admin_id' => $request->user()->id,
            'action' => 'livre_update',
            'target_type' => 'livre',
            'target_id' => $livre->id,
            'metadata' => [
                'titre' => $livre->titre,
            ],
        ]);

        return response()->json([
            'message' => 'Livre modifié.',
            'data' => $livre->fresh(),
        ]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        $livre = Livre::findOrFail($id);

        DB::transaction(function () use ($livre, $request): void {
            if ($livre->image_path) {
                Storage::disk('public')->delete($livre->image_path);
            }

            $livreId = $livre->id;
            $livre->emprunts()->delete();
            $livre->evaluations()->delete();

            $livre->delete();

            // Invalider le cache des livres
            $this->clearLivresCache();

            AuditLog::create([
                'admin_id' => $request->user()->id,
                'action' => 'livre_delete',
                'target_type' => 'livre',
                'target_id' => $livreId,
                'metadata' => [
                    'reason' => 'Livre supprimé par admin',
                ],
            ]);
        });

        return response()->json([
            'message' => 'Livre supprimé.',
            'data' => null,
        ]);
    }

    /**
     * Télécharger un livre numérique
     */
    public function download(Request $request, int $id): \Symfony\Component\HttpFoundation\StreamedResponse|\Illuminate\Http\JsonResponse
    {
        $user = $request->user();
        $livre = Livre::findOrFail($id);

        // Log pour déboguer
        \Log::info("🔍 Tentative de téléchargement - Livre ID: {$livre->id}, disponible_numerique: " . ($livre->disponible_numerique ? 'true' : 'false') . ", fichier_path: " . ($livre->fichier_path ?? 'NULL'));
        
        // Vérifier que le livre est disponible en numérique
        if (!$livre->disponible_numerique || !$livre->fichier_path) {
            \Log::error("❌ Livre non disponible en numérique - disponible_numerique: " . ($livre->disponible_numerique ? 'true' : 'false') . ", fichier_path: " . ($livre->fichier_path ?? 'NULL'));
            return response()->json([
                'message' => 'Ce livre n\'est pas disponible en version numérique.',
                'errors' => [
                    'livre' => ['Version numérique non disponible.'],
                ],
            ], 404);
        }

        // Vérifier que le fichier existe
        if (!Storage::disk('private')->exists($livre->fichier_path)) {
            \Log::error("❌ Fichier non trouvé pour le livre {$livre->id}: {$livre->fichier_path}");
            \Log::error("Disque private root: " . Storage::disk('private')->path(''));
            
            // Lister tous les fichiers dans le répertoire livres
            $allFiles = Storage::disk('private')->allFiles('livres');
            \Log::error("Tous les fichiers dans 'livres': " . json_encode($allFiles));
            
            // Vérifier si le répertoire existe
            if (!Storage::disk('private')->exists('livres')) {
                \Log::error("Le répertoire 'livres' n'existe pas dans le disque private");
            }
            
            // Vérifier avec le chemin absolu aussi
            $absolutePath = Storage::disk('private')->path($livre->fichier_path);
            \Log::error("Chemin absolu tenté: {$absolutePath}");
            \Log::error("Fichier existe (file_exists): " . (file_exists($absolutePath) ? 'OUI' : 'NON'));
            
            // Vérifier les permissions
            if (file_exists($absolutePath)) {
                \Log::error("Permissions du fichier: " . substr(sprintf('%o', fileperms($absolutePath)), -4));
            }
            
            return response()->json([
                'message' => 'Le fichier du livre n\'a pas été trouvé sur le serveur.',
                'errors' => [
                    'livre' => ['Le fichier PDF n\'a pas été uploadé. Veuillez contacter l\'administrateur pour uploader le fichier.'],
                ],
            ], 404);
        }
        
        \Log::info("✅ Fichier trouvé, téléchargement en cours...");

        // Vérifier les permissions selon le rôle
        if ($user->role === 'admin' || $user->role === 'bibliothecaire') {
            // Admin et bibliothécaire peuvent toujours télécharger
            // Utiliser le même système que les cours : Storage::disk()->download() sans nom personnalisé
            try {
                return Storage::disk('private')->download($livre->fichier_path);
            } catch (\Exception $e) {
                \Log::error("Erreur téléchargement livre {$livre->id} (admin/biblio): " . $e->getMessage());
                return response()->json([
                    'message' => 'Problème de téléchargement.',
                    'errors' => [
                        'livre' => ['Impossible de télécharger le fichier.'],
                    ],
                ], 500);
            }
        }

        if ($user->role === 'etudiant') {
            // Pour les livres numériques, permettre le téléchargement SANS emprunt actif
            // L'étudiant peut télécharger le PDF directement, indépendamment de l'emprunt physique
            
            // Optionnel : Logger si l'étudiant a un emprunt actif (pour statistiques uniquement)
            $empruntActif = Emprunt::where('etudiant_id', $user->id)
                ->where('livre_id', $livre->id)
                ->whereIn('statut', [
                    Emprunt::STATUT_EN_COURS, 
                    Emprunt::STATUT_RETARD,
                    Emprunt::STATUT_EN_ATTENTE_RETOUR
                ])
                ->first();

            // Logger le téléchargement
            try {
                AuditLog::create([
                    'admin_id' => $user->id,
                    'action' => 'download-livre',
                    'target_type' => 'livre',
                    'target_id' => $livre->id,
                    'metadata' => [
                        'livre_titre' => $livre->titre,
                        'format' => $livre->format,
                        'emprunt_id' => $empruntActif?->id,
                        'statut_emprunt' => $empruntActif?->statut ?? 'aucun',
                        'type' => 'telechargement_numerique',
                    ],
                ]);
            } catch (\Exception $e) {
                \Log::warning("Erreur lors de la création de l'audit log: " . $e->getMessage());
            }

            // Utiliser le même système que les cours : Storage::disk()->download() sans nom personnalisé
            // Laravel gère automatiquement le nom du fichier depuis le chemin
            try {
                return Storage::disk('private')->download($livre->fichier_path);
            } catch (\Exception $e) {
                \Log::error("Erreur téléchargement livre {$livre->id} par étudiant {$user->id}: " . $e->getMessage());
                \Log::error("Stack trace: " . $e->getTraceAsString());
                return response()->json([
                    'message' => 'Problème de téléchargement.',
                    'errors' => [
                        'livre' => ['Impossible de télécharger le fichier. Le fichier peut ne pas exister.'],
                    ],
                ], 500);
            }
        }

        return response()->json([
            'message' => 'Forbidden.',
            'errors' => [
                'role' => ['Rôle non autorisé pour ce téléchargement.'],
            ],
        ], 403);
    }

    /**
     * Upload un fichier numérique pour un livre (Admin uniquement)
     */
    public function uploadFile(Request $request, int $id): JsonResponse
    {
        $livre = Livre::findOrFail($id);

        $validated = $request->validate([
            'fichier' => [
                'required',
                'file',
                'mimes:pdf,epub,mobi',
                'max:' . (self::MAX_FILE_SIZE / 1024), // 100 MB (converti en kilobytes)
            ],
        ]);

        $file = $validated['fichier'];
        
        try {
            // Stocker le fichier dans le disque private
            $path = $file->store('livres', 'private');
            
            // Vérifier que le fichier a bien été stocké
            if (!$path) {
                \Log::error("Échec du stockage du fichier pour le livre {$livre->id}");
                return response()->json([
                    'message' => 'Problème de stockage.',
                    'errors' => [
                        'fichier' => ['Impossible de stocker le fichier sur le serveur.'],
                    ],
                ], 500);
            }
            
            // Vérifier que le fichier existe réellement
            if (!Storage::disk('private')->exists($path)) {
                \Log::error("Fichier uploadé mais introuvable: {$path} pour le livre {$livre->id}");
                return response()->json([
                    'message' => 'Fichier uploadé mais introuvable sur le serveur.',
                    'errors' => [
                        'fichier' => ['Le fichier n\'a pas pu être vérifié après l\'upload.'],
                    ],
                ], 500);
            }
            
            \Log::info("Fichier uploadé avec succès pour le livre {$livre->id}: {$path}");
            \Log::info("Taille du fichier: " . $file->getSize() . " bytes");
            \Log::info("Format: " . $file->getClientOriginalExtension());

            // Mettre à jour le livre avec toutes les informations
            $livre->update([
                'disponible_numerique' => true,
                'fichier_path' => $path,
                'format' => $file->getClientOriginalExtension(),
                'taille_fichier' => $file->getSize(),
            ]);

            // Recharger le livre depuis la base de données
            $livre->refresh();
            
            // Vérifier que le chemin a bien été sauvegardé
            if ($livre->fichier_path !== $path) {
                \Log::error("Incohérence: chemin sauvegardé ({$livre->fichier_path}) différent du chemin uploadé ({$path})");
            } else {
                \Log::info("✅ Chemin sauvegardé correctement: {$livre->fichier_path}");
            }
            
            // Vérifier que le fichier existe toujours
            if (!Storage::disk('private')->exists($livre->fichier_path)) {
                \Log::error("❌ Fichier n'existe plus après sauvegarde: {$livre->fichier_path}");
            } else {
                \Log::info("✅ Fichier vérifié et existe: {$livre->fichier_path}");
            }
            
            // Log des données complètes du livre
            \Log::info("📚 Livre après upload: disponible_numerique={$livre->disponible_numerique}, fichier_path={$livre->fichier_path}, format={$livre->format}, taille={$livre->taille_fichier}");

            // Invalider le cache des livres
            $this->clearLivresCache();

            AuditLog::create([
                'admin_id' => $request->user()->id,
                'action' => 'upload-livre-numerique',
                'target_type' => 'livre',
                'target_id' => $livre->id,
                'metadata' => [
                    'format' => $file->getClientOriginalExtension(),
                    'taille' => $file->getSize(),
                    'chemin' => $path,
                ],
            ]);

            // Recharger le livre pour s'assurer d'avoir les données à jour
            $livre->refresh();
            
            // Log des données retournées
            \Log::info("📤 Réponse upload - Livre ID: {$livre->id}, disponible_numerique: " . ($livre->disponible_numerique ? 'true' : 'false') . ", fichier_path: {$livre->fichier_path}");
            
            return response()->json([
                'message' => 'Fichier uploadé.',
                'data' => $livre->fresh(),
            ], 201);
        } catch (\Exception $e) {
            \Log::error("Erreur upload fichier pour livre {$livre->id}: " . $e->getMessage());
            \Log::error("Stack trace: " . $e->getTraceAsString());
            return response()->json([
                'message' => 'Problème d\'upload.',
                'errors' => [
                    'fichier' => ['Erreur: ' . $e->getMessage()],
                ],
            ], 500);
        }
    }
}







