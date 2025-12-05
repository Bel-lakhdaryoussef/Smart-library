<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement("ALTER TABLE emprunts MODIFY COLUMN statut ENUM(
            'en_attente_validation',
            'valide',
            'en_cours',
            'retard',
            'en_attente_retour',
            'termine',
            'retourne'
        ) DEFAULT 'en_attente_validation'");
    }

    public function down(): void
    {
        DB::statement("ALTER TABLE emprunts MODIFY COLUMN statut ENUM(
            'en_cours',
            'en_attente_retour',
            'retourne',
            'retard'
        ) DEFAULT 'en_cours'");
    }
};



