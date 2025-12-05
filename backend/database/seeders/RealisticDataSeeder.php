<?php

namespace Database\Seeders;

use App\Models\Cours;
use App\Models\CoursFiliere;
use App\Models\Emprunt;
use App\Models\Evaluation;
use App\Models\Livre;
use App\Models\Reclamation;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Carbon\CarbonImmutable;

class RealisticDataSeeder extends Seeder
{
    public function run(): void
    {
        $this->command->info('Génération des données...');
        
        // Nettoyer les anciennes données
        $this->cleanOldData();

        // 1. Utilisateurs
        $this->createUsers();
        
        // 2. Livres
        $this->createLivres();
        
        // 3. Professeurs et Cours
        $this->createCours();
        
        // 4. Emprunts avec QR codes
        $this->createEmprunts();
        
        // 5. Évaluations
        $this->createEvaluations();
        
        // 6. Réclamations
        $this->createReclamations();

        $this->command->info('Données générées.');
    }

    private function cleanOldData(): void
    {
        $this->command->info('Nettoyage...');
        
        \DB::statement('SET FOREIGN_KEY_CHECKS=0;');
        
        // Supprimer toutes les données liées
        \App\Models\Evaluation::truncate();
        \App\Models\Reclamation::truncate();
        \App\Models\Emprunt::truncate();
        \App\Models\CoursFiliere::truncate();
        \App\Models\Cours::truncate();
        \App\Models\Livre::truncate();
        \App\Models\AuditLog::truncate();
        
        // Supprimer tous les utilisateurs sauf ceux qu'on va créer
        \App\Models\User::whereNotIn('email', [
            'admin@ecole.test',
            'biblio@ecole.test',
            'prof@ecole.test',
            'f.alami@ecole.test',
            'y.idrissi@ecole.test',
        ])->delete();
        
        \DB::statement('SET FOREIGN_KEY_CHECKS=1;');
    }

    private function createUsers(): void
    {
        // Admin
        User::firstOrCreate(
            ['email' => 'admin@ecole.test'],
            [
                'name' => 'Admin Principal',
                'password' => Hash::make('admin1234'),
                'role' => 'admin',
                'filiere' => null,
            ]
        );

        // Bibliothécaire
        User::firstOrCreate(
            ['email' => 'biblio@ecole.test'],
            [
                'name' => 'Bibliothécaire',
                'password' => Hash::make('biblio1234'),
                'role' => 'bibliothecaire',
                'filiere' => null,
            ]
        );

        // Professeurs
        $profs = [
            [
                'name' => 'Professeur Ahmed Benali',
                'email' => 'prof@ecole.test',
                'password' => Hash::make('prof1234'),
            ],
            [
                'name' => 'Professeur Fatima Alami',
                'email' => 'f.alami@ecole.test',
                'password' => Hash::make('prof1234'),
            ],
            [
                'name' => 'Professeur Youssef Idrissi',
                'email' => 'y.idrissi@ecole.test',
                'password' => Hash::make('prof1234'),
            ],
        ];

        foreach ($profs as $prof) {
            User::firstOrCreate(
                ['email' => $prof['email']],
                array_merge($prof, ['role' => 'prof', 'filiere' => null])
            );
        }

        // Étudiants IL (30 étudiants générés)
        User::factory()->count(30)->etudiant('IL')->create();

        // Étudiants ADIA (30 étudiants générés)
        User::factory()->count(30)->etudiant('ADIA')->create();
    }

    private function createLivres(): void
    {
        $livres = [
            // Catégorie: Informatique
            [
                'titre' => 'Programmation Orientée Objet',
                'auteur' => 'Jean Dupont',
                'isbn' => '978-2-1234-5678-9',
                'quantite' => 15,
                'description' => 'Les bases de la POO expliquées simplement. Exemples en Java et C++.',
                'categorie' => 'Informatique',
                'image_path' => 'https://images.unsplash.com/photo-1461749280684-dccba630e2f6?w=400&h=600&fit=crop&q=80',
            ],
            [
                'titre' => 'Bases de Données',
                'auteur' => 'Marie Martin',
                'isbn' => '978-2-1234-5679-0',
                'quantite' => 12,
                'description' => 'SQL, modélisation, requêtes complexes. Avec exercices corrigés.',
                'categorie' => 'Informatique',
                'image_path' => 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=400&h=600&fit=crop&q=80',
            ],
            [
                'titre' => 'Algorithmes et Structures de Données',
                'auteur' => 'Pierre Durand',
                'isbn' => '978-2-1234-5680-1',
                'quantite' => 10,
                'description' => 'Les algorithmes qu\'il faut connaître. Approche pratique avec code.',
                'categorie' => 'Informatique',
                'image_path' => 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=400&h=600&fit=crop&q=80',
            ],
            [
                'titre' => 'Intelligence Artificielle',
                'auteur' => 'Sophie Bernard',
                'isbn' => '978-2-1234-5681-2',
                'quantite' => 8,
                'description' => 'IA et machine learning pour débutants. Concepts de base.',
                'categorie' => 'Informatique',
                'image_path' => 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=400&h=600&fit=crop&q=80',
            ],
            [
                'titre' => 'Sécurité et Cryptographie',
                'auteur' => 'Thomas Leroy',
                'isbn' => '978-2-1234-5682-3',
                'quantite' => 6,
                'description' => 'Comment sécuriser un système. Principes de la cryptographie moderne.',
                'categorie' => 'Informatique',
                'image_path' => 'https://images.unsplash.com/photo-1563013544-824ae1b704d3?w=400&h=600&fit=crop&q=80',
            ],
            [
                'titre' => 'Développement Web',
                'auteur' => 'Sarah Johnson',
                'isbn' => '978-2-1234-5683-4',
                'quantite' => 14,
                'description' => 'HTML, CSS, JavaScript, React. Tout pour créer des sites modernes.',
                'categorie' => 'Informatique',
                'image_path' => 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=400&h=600&fit=crop&q=80',
            ],
            [
                'titre' => 'Réseaux Informatiques',
                'auteur' => 'Marc Dubois',
                'isbn' => '978-2-1234-5684-5',
                'quantite' => 9,
                'description' => 'TCP/IP, protocoles réseau, télécoms. Le fonctionnement des réseaux.',
                'categorie' => 'Informatique',
                'image_path' => 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&h=600&fit=crop&q=80',
            ],
            [
                'titre' => 'Génie Logiciel',
                'auteur' => 'Laura Martinez',
                'isbn' => '978-2-1234-5685-6',
                'quantite' => 11,
                'description' => 'Méthodes agiles, bonnes pratiques, gestion de projet logiciel.',
                'categorie' => 'Informatique',
                'image_path' => 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=400&h=600&fit=crop&q=80',
            ],
            [
                'titre' => 'Systèmes d\'Exploitation',
                'auteur' => 'David Wilson',
                'isbn' => '978-2-1234-5686-7',
                'quantite' => 7,
                'description' => 'Processus, mémoire, gestion des fichiers. Comment ça marche vraiment.',
                'categorie' => 'Informatique',
                'image_path' => 'https://images.unsplash.com/photo-1518770660439-4636190af475?w=400&h=600&fit=crop&q=80',
            ],
            [
                'titre' => 'Architecture Ordinateurs',
                'auteur' => 'Emma Brown',
                'isbn' => '978-2-1234-5687-8',
                'quantite' => 5,
                'description' => 'Le hardware : processeurs, mémoire, composants. Architecture matérielle.',
                'categorie' => 'Informatique',
                'image_path' => 'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=400&h=600&fit=crop&q=80',
            ],
            // Catégorie: Comptabilité
            [
                'titre' => 'Comptabilité Générale',
                'auteur' => 'Michel Lefebvre',
                'isbn' => '978-2-1234-5700-1',
                'quantite' => 18,
                'description' => 'Les fondamentaux de la compta. Exercices et cas pratiques inclus.',
                'categorie' => 'Comptabilité',
                'image_path' => 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=400&h=600&fit=crop&q=80',
            ],
            [
                'titre' => 'Analyse Financière',
                'auteur' => 'Catherine Moreau',
                'isbn' => '978-2-1234-5700-2',
                'quantite' => 13,
                'description' => 'Ratios, tableaux de bord, comment analyser les comptes d\'une entreprise.',
                'categorie' => 'Comptabilité',
                'image_path' => 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=400&h=600&fit=crop&q=80',
            ],
            [
                'titre' => 'Fiscalité Entreprise',
                'auteur' => 'Philippe Rousseau',
                'isbn' => '978-2-1234-5700-3',
                'quantite' => 10,
                'description' => 'TVA, impôt sur les sociétés, déclarations. Guide pratique 2024.',
                'categorie' => 'Comptabilité',
                'image_path' => 'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?w=400&h=600&fit=crop&q=80',
            ],
            [
                'titre' => 'Comptabilité Analytique',
                'auteur' => 'Isabelle Petit',
                'isbn' => '978-2-1234-5700-4',
                'quantite' => 9,
                'description' => 'Calcul des coûts, budgets, contrôle de gestion. Outils pour décider.',
                'categorie' => 'Comptabilité',
                'image_path' => 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400&h=600&fit=crop&q=80',
            ],
            // Catégorie: Finance
            [
                'titre' => 'Finance d\'Entreprise',
                'auteur' => 'Robert Martin',
                'isbn' => '978-2-1234-5701-1',
                'quantite' => 12,
                'description' => 'Trésorerie, investissements, financement. Les bases de la finance.',
                'categorie' => 'Finance',
                'image_path' => 'https://images.unsplash.com/photo-1579621970563-ebec7560ff3e?w=400&h=600&fit=crop&q=80',
            ],
            [
                'titre' => 'Marchés Financiers',
                'auteur' => 'Sophie Laurent',
                'isbn' => '978-2-1234-5701-2',
                'quantite' => 8,
                'description' => 'Bourse, produits financiers, gestion de portefeuille. Comment ça marche.',
                'categorie' => 'Finance',
                'image_path' => 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=400&h=600&fit=crop&q=80',
            ],
            [
                'titre' => 'Risques Financiers',
                'auteur' => 'Alain Bernard',
                'isbn' => '978-2-1234-5701-3',
                'quantite' => 7,
                'description' => 'Identifier et gérer les risques. Outils et méthodes pratiques.',
                'categorie' => 'Finance',
                'image_path' => 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=400&h=600&fit=crop&q=80',
            ],
            // Catégorie: Marketing
            [
                'titre' => 'Marketing Digital',
                'auteur' => 'Julie Dubois',
                'isbn' => '978-2-1234-5702-1',
                'quantite' => 15,
                'description' => 'Réseaux sociaux, SEO, publicité en ligne. Le marketing d\'aujourd\'hui.',
                'categorie' => 'Marketing',
                'image_path' => 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=400&h=600&fit=crop&q=80',
            ],
            [
                'titre' => 'Stratégie Marketing',
                'auteur' => 'Nicolas Petit',
                'isbn' => '978-2-1234-5702-2',
                'quantite' => 11,
                'description' => 'Comment construire une stratégie marketing. Segmentation et positionnement.',
                'categorie' => 'Marketing',
                'image_path' => 'https://images.unsplash.com/photo-1551434678-e076c223a692?w=400&h=600&fit=crop&q=80',
            ],
            [
                'titre' => 'Études de Marché',
                'auteur' => 'Marie-Claire Rousseau',
                'isbn' => '978-2-1234-5702-3',
                'quantite' => 9,
                'description' => 'Comprendre les consommateurs. Méthodes et outils d\'étude.',
                'categorie' => 'Marketing',
                'image_path' => 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=400&h=600&fit=crop&q=80',
            ],
            // Catégorie: Gestion
            [
                'titre' => 'Management',
                'auteur' => 'Pierre Durand',
                'isbn' => '978-2-1234-5703-1',
                'quantite' => 14,
                'description' => 'Leadership, motivation d\'équipe, gestion des conflits. Les bases du management.',
                'categorie' => 'Gestion',
                'image_path' => 'https://images.unsplash.com/photo-1552664730-d307ca884978?w=400&h=600&fit=crop&q=80',
            ],
            [
                'titre' => 'Gestion de Projet',
                'auteur' => 'Céline Moreau',
                'isbn' => '978-2-1234-5703-2',
                'quantite' => 12,
                'description' => 'Méthodes agiles, planning, suivi. Comment mener un projet à bien.',
                'categorie' => 'Gestion',
                'image_path' => 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=400&h=600&fit=crop&q=80',
            ],
            [
                'titre' => 'Stratégie d\'Entreprise',
                'auteur' => 'Jean-Marc Lefevre',
                'isbn' => '978-2-1234-5703-3',
                'quantite' => 10,
                'description' => 'Construire une stratégie, analyser la concurrence, planifier.',
                'categorie' => 'Gestion',
                'image_path' => 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=400&h=600&fit=crop&q=80',
            ],
            // Catégorie: Ressources Humaines
            [
                'titre' => 'Ressources Humaines',
                'auteur' => 'Anne Martin',
                'isbn' => '978-2-1234-5704-1',
                'quantite' => 11,
                'description' => 'Recrutement, formation, évaluation. La gestion des RH en pratique.',
                'categorie' => 'Ressources Humaines',
                'image_path' => 'https://images.unsplash.com/photo-1521737604893-d14cc237f11d?w=400&h=600&fit=crop&q=80',
            ],
            [
                'titre' => 'Droit du Travail',
                'auteur' => 'François Bernard',
                'isbn' => '978-2-1234-5704-2',
                'quantite' => 8,
                'description' => 'Contrats, conventions collectives, relations sociales. Le cadre légal.',
                'categorie' => 'Ressources Humaines',
                'image_path' => 'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?w=400&h=600&fit=crop&q=80',
            ],
        ];

        foreach ($livres as $livre) {
            Livre::firstOrCreate(
                ['isbn' => $livre['isbn']],
                array_merge($livre, [
                    'disponible_numerique' => false,
                    'fichier_path' => null,
                    'format' => null,
                    'taille_fichier' => null,
                ])
            );
        }
    }

    private function createCours(): void
    {
        $profs = User::where('role', 'prof')->get();
        
        if ($profs->isEmpty()) {
            return;
        }

        $coursData = [
            [
                'titre' => 'Programmation Java Avancée',
                'description' => 'Cours approfondi sur la programmation orientée objet en Java',
                'filiere' => 'IL',
                'prof_index' => 0,
            ],
            [
                'titre' => 'Base de Données MySQL',
                'description' => 'Apprentissage de MySQL et des requêtes SQL complexes',
                'filiere' => 'IL',
                'prof_index' => 0,
            ],
            [
                'titre' => 'Développement Web avec React',
                'description' => 'Création d\'applications web modernes avec React',
                'filiere' => 'ADIA',
                'prof_index' => 1,
            ],
            [
                'titre' => 'API REST et Laravel',
                'description' => 'Développement d\'APIs REST avec le framework Laravel',
                'filiere' => 'ADIA',
                'prof_index' => 1,
            ],
            [
                'titre' => 'Sécurité des Applications Web',
                'description' => 'Protection des applications web contre les vulnérabilités',
                'filiere' => 'IL',
                'prof_index' => 2,
            ],
            [
                'titre' => 'Cloud Computing et DevOps',
                'description' => 'Introduction au cloud computing et aux pratiques DevOps',
                'filiere' => 'ADIA',
                'prof_index' => 2,
            ],
        ];

        foreach ($coursData as $coursInfo) {
            $prof = $profs[$coursInfo['prof_index'] % $profs->count()];
            
            $cours = Cours::create([
                'titre' => $coursInfo['titre'],
                'description' => $coursInfo['description'],
                'prof_id' => $prof->id,
                'fichier_path' => 'cours/simule_' . str_replace(' ', '_', strtolower($coursInfo['titre'])) . '.pdf',
                'taille' => 1024000, // 1MB simulé
                'extension' => 'pdf',
            ]);

            CoursFiliere::create([
                'cours_id' => $cours->id,
                'filiere' => $coursInfo['filiere'],
            ]);
        }
    }

    private function createEmprunts(): void
    {
        $etudiants = User::where('role', 'etudiant')->get();
        $livres = Livre::all();

        if ($etudiants->isEmpty() || $livres->isEmpty()) {
            return;
        }

        // Créer quelques emprunts réalistes (utiliser les premiers étudiants générés)
        $premiersEtudiants = $etudiants->take(7)->values();
        
        if ($premiersEtudiants->count() >= 7) {
            $empruntsData = [
                // Emprunts en cours
                ['etudiant' => $premiersEtudiants[0], 'livre_isbn' => '978-2-1234-5678-9', 'jours_passe' => 5],
                ['etudiant' => $premiersEtudiants[1], 'livre_isbn' => '978-2-1234-5679-0', 'jours_passe' => 3],
                ['etudiant' => $premiersEtudiants[2], 'livre_isbn' => '978-2-1234-5680-1', 'jours_passe' => 10],
                ['etudiant' => $premiersEtudiants[3], 'livre_isbn' => '978-2-1234-5683-4', 'jours_passe' => 2],
                ['etudiant' => $premiersEtudiants[4], 'livre_isbn' => '978-2-1234-5681-2', 'jours_passe' => 7],
                
                // Emprunts retournés
                ['etudiant' => $premiersEtudiants[5], 'livre_isbn' => '978-2-1234-5682-3', 'jours_passe' => 20, 'retourne' => true],
                ['etudiant' => $premiersEtudiants[6], 'livre_isbn' => '978-2-1234-5684-5', 'jours_passe' => 25, 'retourne' => true],
            ];
        } else {
            $empruntsData = [];
        }

        foreach ($empruntsData as $data) {
            $etudiant = $data['etudiant'];
            $livre = Livre::where('isbn', $data['livre_isbn'])->first();

            if (!$etudiant || !$livre || $livre->quantite <= 0) {
                continue;
            }

            $dateEmprunt = CarbonImmutable::today()->subDays($data['jours_passe']);
            $dateRetourPrevue = $dateEmprunt->addDays(14);
            
            $statut = isset($data['retourne']) && $data['retourne'] 
                ? Emprunt::STATUT_RETOURNE 
                : Emprunt::STATUT_EN_COURS;

            $dateRetourEffective = null;
            if ($statut === Emprunt::STATUT_RETOURNE) {
                $dateRetourEffective = $dateRetourPrevue->addDays(2);
            }

            $token = \Illuminate\Support\Str::random(32);

            $emprunt = Emprunt::create([
                'etudiant_id' => $etudiant->id,
                'livre_id' => $livre->id,
                'date_emprunt' => $dateEmprunt,
                'date_retour_prevue' => $dateRetourPrevue,
                'date_retour_effective' => $dateRetourEffective,
                'statut' => $statut,
                'reservation_token' => hash('sha256', $token),
            ]);

            // Générer le QR code pour les emprunts en cours
            if ($statut === Emprunt::STATUT_EN_COURS) {
                $this->genererQrCode($emprunt, $token);
                $livre->decrement('quantite');
            } else {
                // Pour les retours, incrémenter la quantité
                $livre->increment('quantite');
            }
        }
    }

    private function genererQrCode(Emprunt $emprunt, string $token): void
    {
        try {
            $emprunt->load(['etudiant', 'livre']);

            $qrData = [
                'type' => 'reservation',
                'emprunt_id' => $emprunt->id,
                'token' => $token,
                'etudiant_id' => $emprunt->etudiant_id,
                'etudiant_nom' => $emprunt->etudiant->name,
                'livre_id' => $emprunt->livre_id,
                'livre_titre' => $emprunt->livre->titre,
                'livre_isbn' => $emprunt->livre->isbn,
                'date_emprunt' => $emprunt->date_emprunt->toDateString(),
                'date_retour_prevue' => $emprunt->date_retour_prevue->toDateString(),
                'timestamp' => now()->toIso8601String(),
            ];

            $qrUrl = \App\Services\QrCodeService::generateQrCodeUrl($qrData);
            $qrPath = "qr_codes/emprunt_{$emprunt->id}.png";
            $saved = \App\Services\QrCodeService::downloadAndSaveQrCode($qrUrl, $qrPath);

            $emprunt->update([
                'qr_code_path' => $saved ? $qrPath : null,
                'qr_generated_at' => now(),
            ]);
        } catch (\Exception $e) {
            \Log::error("Erreur génération QR code: " . $e->getMessage());
        }
    }

    private function createEvaluations(): void
    {
        $etudiants = User::where('role', 'etudiant')->take(5)->get();
        $livres = Livre::take(3)->get();

        foreach ($livres as $livre) {
            foreach ($etudiants as $etudiant) {
                Evaluation::firstOrCreate(
                    ['livre_id' => $livre->id, 'user_id' => $etudiant->id],
                    [
                        'note' => fake()->numberBetween(4, 5),
                        'commentaire' => fake()->optional()->sentence(),
                    ]
                );
            }
        }
    }

    private function createReclamations(): void
    {
        $etudiants = User::where('role', 'etudiant')->take(3)->get();

        $sujets = [
            'Livre manquant à la bibliothèque',
            'Demande de prolongation d\'emprunt',
            'Question sur les horaires d\'ouverture',
        ];

        foreach ($etudiants as $index => $etudiant) {
            Reclamation::create([
                'etudiant_id' => $etudiant->id,
                'sujet' => $sujets[$index % count($sujets)],
                'message' => 'Bonjour, j\'aimerais obtenir des informations concernant ma demande.',
                'statut' => $index === 0 ? Reclamation::STATUT_EN_ATTENTE : Reclamation::STATUT_EN_COURS,
            ]);
        }
    }
}

