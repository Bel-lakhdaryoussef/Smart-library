<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('annonces', function (Blueprint $table) {
            $table->id();
            $table->foreignId('prof_id')->constrained('users')->cascadeOnDelete();
            $table->string('titre');
            $table->text('contenu');
            $table->enum('filiere', ['IL', 'ADIA', 'TOUS'])->default('TOUS');
            $table->boolean('publie')->default(true);
            $table->timestamp('date_publication')->useCurrent();
            $table->timestamps();

            $table->index('prof_id');
            $table->index('filiere');
            $table->index('publie');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('annonces');
    }
};




