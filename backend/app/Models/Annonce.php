<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Annonce extends Model
{
    use HasFactory;

    protected $fillable = [
        'prof_id',
        'titre',
        'contenu',
        'filiere',
        'publie',
        'date_publication',
        'duree_affichage_jours',
        'date_expiration',
    ];

    protected $casts = [
        'publie' => 'boolean',
        'date_publication' => 'datetime',
        'date_expiration' => 'datetime',
        'duree_affichage_jours' => 'integer',
    ];

    public function prof(): BelongsTo
    {
        return $this->belongsTo(User::class, 'prof_id');
    }
}



