<?php

namespace Database\Factories;

use App\Models\Livre;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Livre>
 */
class LivreFactory extends Factory
{
    protected $model = Livre::class;

    public function definition(): array
    {
        $isbn = fake()->unique()->isbn13();
        
        // Catégories disponibles
        $categories = [
            'Informatique',
            'Comptabilité',
            'Finance',
            'Marketing',
            'Gestion',
            'Ressources Humaines',
            'Économie',
            'Droit',
            'Communication',
        ];
        
        // Images thématiques de livres depuis Unsplash
        $bookImages = [
            'https://images.unsplash.com/photo-1461749280684-dccba630e2f6?w=400&h=600&fit=crop&q=80', // Code
            'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=400&h=600&fit=crop&q=80', // Database
            'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=400&h=600&fit=crop&q=80', // Algorithms
            'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=400&h=600&fit=crop&q=80', // AI
            'https://images.unsplash.com/photo-1563013544-824ae1b704d3?w=400&h=600&fit=crop&q=80', // Security
            'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=400&h=600&fit=crop&q=80', // Web
            'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&h=600&fit=crop&q=80', // Networks
            'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=400&h=600&fit=crop&q=80', // Software
            'https://images.unsplash.com/photo-1518770660439-4636190af475?w=400&h=600&fit=crop&q=80', // OS
            'https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=400&h=600&fit=crop&q=80', // Hardware
        ];
        
        return [
            'titre' => fake()->sentence(3),
            'auteur' => fake()->name(),
            'isbn' => $isbn,
            'quantite' => fake()->numberBetween(1, 10),
            'description' => fake()->paragraph(),
            'categorie' => fake()->randomElement($categories),
            // Sélectionner une image aléatoire parmi les images thématiques
            'image_path' => fake()->randomElement($bookImages),
        ];
    }
}







