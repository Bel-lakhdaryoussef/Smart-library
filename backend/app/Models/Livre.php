<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Livre extends Model
{
    use HasFactory;

    protected $fillable = [
        'titre',
        'auteur',
        'isbn',
        'quantite',
        'description',
        'categorie',
        'image_path',
        'disponible_numerique',
        'fichier_path',
        'format',
        'taille_fichier',
    ];

    /**
     * Les accessors à inclure automatiquement dans les réponses JSON
     */
    protected $appends = ['disponible', 'image_url'];

    public function emprunts(): HasMany
    {
        return $this->hasMany(Emprunt::class);
    }

    public function evaluations(): HasMany
    {
        return $this->hasMany(Evaluation::class);
    }

    /**
     * Accessor pour calculer la disponibilité basée sur la quantité
     */
    public function getDisponibleAttribute(): bool
    {
        return $this->quantite > 0;
    }

    /**
     * Accessor pour générer automatiquement une URL d'image de couverture
     * Utilise image_path si disponible, sinon génère une URL basée sur l'ISBN
     */
    public function getImageUrlAttribute(): ?string
    {
        // Si une image_path personnalisée existe, l'utiliser
        if ($this->image_path) {
            // Si c'est une URL complète, la retourner telle quelle
            if (filter_var($this->image_path, FILTER_VALIDATE_URL)) {
                return $this->image_path;
            }
            // Sinon, construire l'URL depuis le storage
            return asset('storage/' . $this->image_path);
        }

        // Sinon, générer une URL d'image basée sur l'ISBN
        if ($this->isbn) {
            // Nettoyer l'ISBN (enlever les tirets et espaces)
            $cleanIsbn = preg_replace('/[^0-9X]/', '', $this->isbn);
            
            // Essayer Open Library API (gratuit, pas besoin d'API key)
            // Format: https://covers.openlibrary.org/b/isbn/{isbn}-L.jpg
            if (!empty($cleanIsbn)) {
                return "https://covers.openlibrary.org/b/isbn/{$cleanIsbn}-L.jpg?default=false";
            }
        }

        // Image par défaut si aucune image n'est disponible
        return null;
    }
}







