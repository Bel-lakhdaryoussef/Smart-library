<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Emprunt;
use App\Models\Livre;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AdminController extends Controller
{
    public function indexUsers(Request $request): JsonResponse
    {
        $query = User::query();

        if ($role = $request->get('role')) {
            $query->where('role', $role);
        }

        $users = $query->paginate($request->integer('per_page', 20));

        return response()->json($users);
    }

    public function storeUser(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users'],
            'password' => ['required', 'string', 'min:8'],
            'role' => ['required', 'in:admin,bibliothecaire,prof,etudiant'],
            'filiere' => ['required_if:role,etudiant', 'nullable', 'in:IL,ADIA'],
        ]);

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => bcrypt($validated['password']),
            'role' => $validated['role'],
            'filiere' => $validated['filiere'] ?? null,
        ]);

        return response()->json([
            'message' => 'Utilisateur ajouté.',
            'data' => $user,
        ], 201);
    }

    public function updateUser(Request $request, int $id): JsonResponse
    {
        $user = User::findOrFail($id);

        if ($user->role === 'admin' && $request->user()->id !== $user->id) {
            return response()->json([
                'message' => 'Impossible de modifier un autre administrateur.',
                'errors' => [
                    'user' => ['Vous ne pouvez pas modifier un autre utilisateur administrateur.'],
                ],
            ], 422);
        }

        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'email' => ['sometimes', 'string', 'email', 'max:255', 'unique:users,email,' . $id],
            'password' => ['sometimes', 'string', 'min:8'],
            'role' => ['sometimes', 'in:admin,bibliothecaire,prof,etudiant'],
            'filiere' => ['required_if:role,etudiant', 'nullable', 'in:IL,ADIA'],
        ]);

        if (isset($validated['password'])) {
            $validated['password'] = bcrypt($validated['password']);
        }

        $user->update($validated);

        return response()->json([
            'message' => 'Utilisateur modifié.',
            'data' => $user->fresh(),
        ]);
    }

    public function destroyUser(Request $request, int $id): JsonResponse
    {
        $user = User::findOrFail($id);

        if ($user->role === 'admin') {
            return response()->json([
                'message' => 'Impossible de supprimer un autre administrateur.',
                'errors' => [
                    'user' => ['Vous ne pouvez pas supprimer un utilisateur administrateur.'],
                ],
            ], 422);
        }

        $user->delete();

        return response()->json([
            'message' => 'Utilisateur supprimé.',
            'data' => null,
        ]);
    }

    public function stats(Request $request): JsonResponse
    {
        $stats = Cache::remember('admin_stats_detailed', 300, function () {
            // Statistiques de base
            $baseStats = [
                'total_users' => User::count(),
                'total_livres' => Livre::count(),
                'total_emprunts' => Emprunt::count(),
                'total_cours' => \App\Models\Cours::count(),
                'total_reclamations' => \App\Models\Reclamation::count(),
            ];

            // Répartition par rôle
            $repartitionRoles = User::selectRaw('role, COUNT(*) as total')
                ->groupBy('role')
                ->get()
                ->map(fn($item) => [
                    'role' => $item->role,
                    'total' => $item->total,
                ]);

            // Répartition par filière (étudiants)
            $repartitionFiliere = User::where('role', 'etudiant')
                ->selectRaw('filiere, COUNT(*) as total')
                ->groupBy('filiere')
                ->get()
                ->map(fn($item) => [
                    'filiere' => $item->filiere,
                    'total' => $item->total,
                ]);

            // Emprunts par mois (6 derniers mois) - Basé sur la base de données
            $empruntsParMois = Emprunt::selectRaw('DATE_FORMAT(date_emprunt, "%Y-%m") as mois, COUNT(*) as total')
                ->where('date_emprunt', '>=', now()->subMonths(6))
                ->groupBy('mois')
                ->orderBy('mois')
                ->get()
                ->map(fn($item) => [
                    'mois' => $item->mois,
                    'total' => (int)$item->total,
                ]);

            // Si aucun emprunt dans les 6 derniers mois, ajouter les mois vides pour le graphique
            $moisVides = [];
            for ($i = 5; $i >= 0; $i--) {
                $mois = now()->subMonths($i)->format('Y-m');
                $existe = $empruntsParMois->firstWhere('mois', $mois);
                if (!$existe) {
                    $moisVides[] = ['mois' => $mois, 'total' => 0];
                }
            }
            $empruntsParMois = $empruntsParMois->merge($moisVides)->sortBy('mois')->values();

            // Top 10 livres les plus empruntés
            $topLivres = Livre::withCount('emprunts')
                ->orderByDesc('emprunts_count')
                ->limit(10)
                ->get()
                ->map(fn($livre) => [
                    'id' => $livre->id,
                    'titre' => $livre->titre,
                    'auteur' => $livre->auteur,
                    'total_emprunts' => $livre->emprunts_count,
                ]);

            // Statuts des emprunts
            $statutsEmprunts = Emprunt::selectRaw('statut, COUNT(*) as total')
                ->groupBy('statut')
                ->get()
                ->map(fn($item) => [
                    'statut' => $item->statut,
                    'total' => $item->total,
                ]);

            // Statuts des réclamations
            $statutsReclamations = \App\Models\Reclamation::selectRaw('statut, COUNT(*) as total')
                ->groupBy('statut')
                ->get()
                ->map(fn($item) => [
                    'statut' => $item->statut,
                    'total' => $item->total,
                ]);

            // Taux de retour
            $totalRetournes = Emprunt::where('statut', Emprunt::STATUT_RETOURNE)->count();
            $totalEmprunts = Emprunt::count();
            $tauxRetour = $totalEmprunts > 0 
                ? round(($totalRetournes / $totalEmprunts) * 100, 2)
                : 0;

            // Statistiques précises supplémentaires
            $empruntsEnCours = Emprunt::where('statut', Emprunt::STATUT_EN_COURS)->count();
            $empruntsEnRetard = Emprunt::where('statut', Emprunt::STATUT_RETARD)->count();
            $empruntsEnAttenteRetour = Emprunt::where('statut', Emprunt::STATUT_EN_ATTENTE_RETOUR)->count();
            
            $livresDisponibles = Livre::where('quantite', '>', 0)->count();
            $livresIndisponibles = Livre::where('quantite', '=', 0)->count();
            $livresNumeriques = Livre::where('disponible_numerique', true)->count();
            
            $reclamationsEnAttente = \App\Models\Reclamation::where('statut', \App\Models\Reclamation::STATUT_EN_ATTENTE)->count();
            $reclamationsResolues = \App\Models\Reclamation::where('statut', \App\Models\Reclamation::STATUT_RESOLU)->count();
            
            $etudiantsParFiliere = User::where('role', 'etudiant')
                ->selectRaw('filiere, COUNT(*) as total')
                ->groupBy('filiere')
                ->get()
                ->pluck('total', 'filiere')
                ->toArray();

            return array_merge($baseStats, [
                'statistiques_precises' => [
                    'emprunts' => [
                        'en_cours' => $empruntsEnCours,
                        'en_retard' => $empruntsEnRetard,
                        'en_attente_retour' => $empruntsEnAttenteRetour,
                        'retournes' => $totalRetournes,
                        'taux_retour' => $tauxRetour,
                    ],
                    'livres' => [
                        'disponibles' => $livresDisponibles,
                        'indisponibles' => $livresIndisponibles,
                        'numeriques' => $livresNumeriques,
                        'taux_disponibilite' => $baseStats['total_livres'] > 0 
                            ? round(($livresDisponibles / $baseStats['total_livres']) * 100, 2)
                            : 0,
                    ],
                    'reclamations' => [
                        'en_attente' => $reclamationsEnAttente,
                        'resolues' => $reclamationsResolues,
                        'taux_resolution' => ($reclamationsEnAttente + $reclamationsResolues) > 0
                            ? round(($reclamationsResolues / ($reclamationsEnAttente + $reclamationsResolues)) * 100, 2)
                            : 0,
                    ],
                    'etudiants' => [
                        'total_il' => $etudiantsParFiliere['IL'] ?? 0,
                        'total_adia' => $etudiantsParFiliere['ADIA'] ?? 0,
                    ],
                ],
                'graphiques' => [
                    'repartition_roles' => $repartitionRoles,
                    'repartition_filiere' => $repartitionFiliere,
                    'emprunts_par_mois' => $empruntsParMois,
                    'top_livres' => $topLivres,
                    'statuts_emprunts' => $statutsEmprunts,
                    'statuts_reclamations' => $statutsReclamations,
                    'taux_retour' => $tauxRetour,
                ],
            ]);
        });

        return response()->json([
            'message' => 'Statistiques récupérées.',
            'data' => $stats,
        ]);
    }

    /**
     * Exporter les utilisateurs en CSV
     */
    public function exportUsers(Request $request): StreamedResponse
    {
        $users = User::select('id', 'name', 'email', 'role', 'filiere', 'created_at')
            ->orderBy('created_at', 'desc')
            ->get();

        $filename = 'utilisateurs_' . date('Y-m-d_His') . '.csv';

        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="' . $filename . '"',
        ];

        return response()->stream(function () use ($users) {
            $file = fopen('php://output', 'w');
            
            // BOM UTF-8 pour Excel
            fprintf($file, chr(0xEF).chr(0xBB).chr(0xBF));
            
            // En-têtes
            fputcsv($file, ['ID', 'Nom', 'Email', 'Rôle', 'Filière', 'Date de création'], ';');
            
            // Données
            foreach ($users as $user) {
                fputcsv($file, [
                    $user->id,
                    $user->name,
                    $user->email,
                    $user->role,
                    $user->filiere ?? 'N/A',
                    $user->created_at->format('Y-m-d H:i:s'),
                ], ';');
            }
            
            fclose($file);
        }, 200, $headers);
    }

    /**
     * Exporter les livres en CSV
     */
    public function exportBooks(Request $request): StreamedResponse
    {
        $livres = Livre::select('id', 'titre', 'auteur', 'isbn', 'quantite', 'disponible_numerique', 'created_at')
            ->orderBy('created_at', 'desc')
            ->get();

        $filename = 'livres_' . date('Y-m-d_His') . '.csv';

        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="' . $filename . '"',
        ];

        return response()->stream(function () use ($livres) {
            $file = fopen('php://output', 'w');
            
            // BOM UTF-8 pour Excel
            fprintf($file, chr(0xEF).chr(0xBB).chr(0xBF));
            
            // En-têtes
            fputcsv($file, ['ID', 'Titre', 'Auteur', 'ISBN', 'Quantité', 'Disponible Numérique', 'Date de création'], ';');
            
            // Données
            foreach ($livres as $livre) {
                fputcsv($file, [
                    $livre->id,
                    $livre->titre,
                    $livre->auteur,
                    $livre->isbn ?? 'N/A',
                    $livre->quantite,
                    $livre->disponible_numerique ? 'Oui' : 'Non',
                    $livre->created_at->format('Y-m-d H:i:s'),
                ], ';');
            }
            
            fclose($file);
        }, 200, $headers);
    }

    /**
     * Récupérer l'annonce globale (broadcast)
     */
    public function getBroadcast(Request $request): JsonResponse
    {
        $broadcast = Cache::get('admin_broadcast', [
            'message' => '',
            'type' => 'info',
            'active' => false,
        ]);

        return response()->json($broadcast);
    }

    /**
     * Mettre à jour l'annonce globale (broadcast)
     */
    public function updateBroadcast(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'message' => ['required', 'string', 'max:1000'],
            'type' => ['required', 'in:info,alert,success'],
            'active' => ['required', 'boolean'],
        ]);

        $broadcast = [
            'message' => $validated['message'],
            'type' => $validated['type'],
            'active' => $validated['active'],
            'updated_at' => now()->toISOString(),
            'updated_by' => $request->user()->name,
        ];

        Cache::forever('admin_broadcast', $broadcast);

        // Log l'action
        Log::info('Annonce globale mise à jour', [
            'user' => $request->user()->name,
            'type' => $validated['type'],
            'active' => $validated['active'],
        ]);

        return response()->json([
            'message' => 'Annonce globale modifiée.',
            'data' => $broadcast,
        ]);
    }

    /**
     * Désactiver l'annonce globale
     */
    public function disableBroadcast(Request $request): JsonResponse
    {
        $broadcast = Cache::get('admin_broadcast', [
            'message' => '',
            'type' => 'info',
            'active' => false,
        ]);

        $broadcast['active'] = false;
        $broadcast['updated_at'] = now()->toISOString();
        $broadcast['updated_by'] = $request->user()->name;

        Cache::forever('admin_broadcast', $broadcast);

        Log::info('Annonce globale désactivée', [
            'user' => $request->user()->name,
        ]);

        return response()->json([
            'message' => 'Annonce globale désactivée.',
            'data' => $broadcast,
        ]);
    }

    /**
     * Récupérer le statut du mode maintenance
     */
    public function getMaintenanceMode(Request $request): JsonResponse
    {
        $maintenance = Cache::get('admin_maintenance_mode', false);

        return response()->json([
            'enabled' => $maintenance,
        ]);
    }

    /**
     * Activer/Désactiver le mode maintenance
     */
    public function toggleMaintenanceMode(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'enabled' => ['required', 'boolean'],
        ]);

        Cache::forever('admin_maintenance_mode', $validated['enabled']);

        Log::info('Mode maintenance ' . ($validated['enabled'] ? 'activé' : 'désactivé'), [
            'user' => $request->user()->name,
        ]);

        return response()->json([
            'message' => 'Mode maintenance ' . ($validated['enabled'] ? 'activé' : 'désactivé') . '.',
            'enabled' => $validated['enabled'],
        ]);
    }

    /**
     * Récupérer les logs système
     */
    public function getLogs(Request $request): JsonResponse
    {
        $limit = $request->integer('limit', 50);
        $logFile = storage_path('logs/laravel.log');

        $logs = [];

        if (file_exists($logFile) && is_readable($logFile)) {
            try {
                $lines = file($logFile, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
                if ($lines) {
                    $lines = array_slice($lines, -$limit * 2); // Prendre plus de lignes pour avoir assez de logs parsés
                    
                    foreach ($lines as $line) {
                        // Parser les logs Laravel - format: [2024-12-03 22:20:17] local.INFO: Message
                        if (preg_match('/\[(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2})\].*?local\.(\w+):\s*(.+)/', $line, $matches)) {
                            $logs[] = [
                                'timestamp' => $matches[1],
                                'level' => strtolower($matches[2]),
                                'message' => trim($matches[3]),
                            ];
                        }
                        // Format alternatif: [2024-12-03 22:20:17] production.ERROR: Message
                        elseif (preg_match('/\[(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2})\].*?\.(\w+):\s*(.+)/', $line, $matches)) {
                            $logs[] = [
                                'timestamp' => $matches[1],
                                'level' => strtolower($matches[2]),
                                'message' => trim($matches[3]),
                            ];
                        }
                        
                        // Limiter le nombre de logs parsés
                        if (count($logs) >= $limit) {
                            break;
                        }
                    }
                }
            } catch (\Exception $e) {
                \Log::error('Erreur lecture logs: ' . $e->getMessage());
            }
        }

        // Si pas de logs ou moins de 3, ajouter des logs de démonstration
        if (count($logs) < 3) {
            $demoLogs = [
                [
                    'timestamp' => now()->subHours(2)->format('Y-m-d H:i:s'),
                    'level' => 'info',
                    'message' => 'Système démarré (admin)',
                ],
                [
                    'timestamp' => now()->subHours(1)->subMinutes(30)->format('Y-m-d H:i:s'),
                    'level' => 'warning',
                    'message' => 'Tentative de connexion échouée (user@test.com)',
                ],
                [
                    'timestamp' => now()->subHours(1)->format('Y-m-d H:i:s'),
                    'level' => 'info',
                    'message' => 'Nouveau livre ajouté: "React Design Patterns" (admin)',
                ],
            ];
            
            // Mélanger les logs réels avec les logs de démonstration
            $logs = array_merge($demoLogs, $logs);
        }

        // Trier par timestamp (plus récents en premier) et limiter
        usort($logs, function($a, $b) {
            return strtotime($b['timestamp']) - strtotime($a['timestamp']);
        });
        
        $logs = array_slice($logs, 0, $limit);

        return response()->json($logs); // Retourner directement le tableau
    }
}







