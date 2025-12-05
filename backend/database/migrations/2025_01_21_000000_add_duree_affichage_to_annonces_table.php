<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('annonces', function (Blueprint $table) {
            $table->integer('duree_affichage_jours')->default(7)->after('date_publication');
            $table->timestamp('date_expiration')->nullable()->after('duree_affichage_jours');
        });
    }

    public function down(): void
    {
        Schema::table('annonces', function (Blueprint $table) {
            $table->dropColumn(['duree_affichage_jours', 'date_expiration']);
        });
    }
};


