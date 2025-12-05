<?php

namespace Database\Seeders;

use App\Models\Livre;
use Illuminate\Database\Seeder;

class LivreSeeder extends Seeder
{
    public function run(): void
    {
        // Créer 50 livres pour avoir plus de variété
        Livre::factory()->count(50)->create();
        
        // Ajouter quelques livres spécifiques avec des données réalistes et des images thématiques
        $livresSpecifiques = [
            [
                'titre' => 'Programmation Orientée Objet',
                'auteur' => 'Jean Dupont',
                'isbn' => '978-2-1234-5678-9',
                'quantite' => 15,
                'description' => 'Les bases de la POO. Exemples en Java et C++.',
                'categorie' => 'Informatique',
                'image_path' => 'https://images.unsplash.com/photo-1461749280684-dccba630e2f6?w=400&h=600&fit=crop&q=80',
            ],
            [
                'titre' => 'Bases de Données',
                'auteur' => 'Marie Martin',
                'isbn' => '978-2-1234-5679-0',
                'quantite' => 12,
                'description' => 'SQL et modélisation. Les fondamentaux.',
                'categorie' => 'Informatique',
                'image_path' => 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=400&h=600&fit=crop&q=80',
            ],
            [
                'titre' => 'Algorithmes et Structures de Données',
                'auteur' => 'Pierre Durand',
                'isbn' => '978-2-1234-5680-1',
                'quantite' => 10,
                'description' => 'Les algorithmes essentiels. Approche pratique.',
                'categorie' => 'Informatique',
                'image_path' => 'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=400&h=600&fit=crop&q=80',
            ],
            [
                'titre' => 'Intelligence Artificielle',
                'auteur' => 'Sophie Bernard',
                'isbn' => '978-2-1234-5681-2',
                'quantite' => 8,
                'description' => 'IA et machine learning pour débutants.',
                'categorie' => 'Informatique',
                'image_path' => 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=400&h=600&fit=crop&q=80',
            ],
            [
                'titre' => 'Sécurité et Cryptographie',
                'auteur' => 'Thomas Leroy',
                'isbn' => '978-2-1234-5682-3',
                'quantite' => 6,
                'description' => 'Comment sécuriser un système. Principes de base.',
                'categorie' => 'Informatique',
                'image_path' => 'https://images.unsplash.com/photo-1563013544-824ae1b704d3?w=400&h=600&fit=crop&q=80',
            ],
        ];

        foreach ($livresSpecifiques as $livre) {
            Livre::create($livre);
        }
    }
}





