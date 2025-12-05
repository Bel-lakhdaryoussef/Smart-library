<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\LivreController;
use App\Http\Controllers\Api\CoursController;
use App\Http\Controllers\Api\EmpruntController;
use App\Http\Controllers\Api\ReclamationController;
use App\Http\Controllers\Api\EtudiantController;
use App\Http\Controllers\Api\BibliothecaireController;
use App\Http\Controllers\Api\BiblioValidationController;
use App\Http\Controllers\Api\SearchController;
use App\Http\Controllers\Api\AnnonceController;

Route::prefix('v1')->group(function () {
    // Auth
    Route::post('auth/login', [AuthController::class, 'login'])->middleware('throttle:5,1');
    Route::post('auth/register', [AuthController::class, 'register']);
    Route::post('auth/refresh', [AuthController::class, 'refresh']);

    // Endpoint pour vérifier le mode maintenance (accessible même en maintenance, mais nécessite auth)
    Route::middleware(['auth:sanctum'])->group(function () {
        Route::get('maintenance/status', [AdminController::class, 'getMaintenanceMode']);
    });

    Route::middleware(['auth:sanctum'])->group(function () {
        Route::post('auth/logout', [AuthController::class, 'logout']);

        // Admin (exempté du mode maintenance)
        Route::middleware('role:admin')->group(function () {
            Route::get('admin/users', [AdminController::class, 'indexUsers']);
            Route::post('admin/users', [AdminController::class, 'storeUser']);
            Route::put('admin/users/{id}', [AdminController::class, 'updateUser']);
            Route::delete('admin/users/{id}', [AdminController::class, 'destroyUser']);
            Route::get('admin/stats', [AdminController::class, 'stats']);
            // Exports
            Route::get('admin/export/users', [AdminController::class, 'exportUsers']);
            Route::get('admin/export/books', [AdminController::class, 'exportBooks']);
            // Broadcast (Annonces globales)
            Route::get('admin/broadcast', [AdminController::class, 'getBroadcast']);
            Route::post('admin/broadcast', [AdminController::class, 'updateBroadcast']);
            Route::post('admin/broadcast/disable', [AdminController::class, 'disableBroadcast']);
            // Mode maintenance
            Route::get('admin/maintenance', [AdminController::class, 'getMaintenanceMode']);
            Route::post('admin/maintenance', [AdminController::class, 'toggleMaintenanceMode']);
            // Logs système
            Route::get('admin/logs', [AdminController::class, 'getLogs']);
        });

        // Livres (avec vérification maintenance pour non-admins)
        Route::middleware('maintenance')->group(function () {
            Route::get('livres', [LivreController::class, 'index']);
            Route::get('livres/{id}/download', [LivreController::class, 'download']);
        });
        Route::middleware('role:admin')->group(function () {
            Route::post('livres', [LivreController::class, 'store']);
            Route::put('livres/{id}', [LivreController::class, 'update']);
            Route::delete('livres/{id}', [LivreController::class, 'destroy']);
            Route::post('livres/{id}/upload-file', [LivreController::class, 'uploadFile']);
        });

        // Cours (avec vérification maintenance pour non-admins)
        Route::middleware('maintenance')->group(function () {
            Route::get('cours', [CoursController::class, 'index']);
            Route::get('mes-cours', [CoursController::class, 'mesCours']);
            Route::get('cours/{id}/download', [CoursController::class, 'download']);
        });
        Route::middleware(['role:prof', 'maintenance'])->group(function () {
            Route::get('prof/stats', [CoursController::class, 'stats']);
            Route::post('cours', [CoursController::class, 'store']);
            Route::put('cours/{id}', [CoursController::class, 'update']);
        });
        // Admin peut aussi supprimer des cours (prof bloqué en maintenance)
        Route::middleware('role:admin,prof')->group(function () {
            Route::delete('cours/{id}', [CoursController::class, 'destroy']);
        });

        // Emprunts & Bibliothécaire (avec vérification maintenance pour non-admins)
        Route::middleware('maintenance')->group(function () {
            Route::get('emprunts', [EmpruntController::class, 'index']);
            Route::post('reserve', [EmpruntController::class, 'reserve']);
            Route::post('retour', [EmpruntController::class, 'retour']);
            Route::delete('emprunts/{id}/annuler', [EmpruntController::class, 'annulerReservation']);
            Route::get('emprunts/{id}/qr-code', [EmpruntController::class, 'downloadQrCode']);
            Route::get('emprunts/{id}/qr-info', [EmpruntController::class, 'getQrCodeInfo']);
            Route::post('emprunts/{id}/regenerate-qr', [EmpruntController::class, 'regenerateQrCode']);
        });

        Route::middleware(['role:admin,bibliothecaire', 'maintenance'])->group(function () {
            Route::get('biblio/emprunts', [BibliothecaireController::class, 'emprunts']);
            Route::get('biblio/reclamations', [BibliothecaireController::class, 'reclamations']);
            Route::post('biblio/reclamations/{id}/repondre', [BibliothecaireController::class, 'repondreReclamation']);
            Route::put('biblio/reclamations/{id}/statut', [BibliothecaireController::class, 'updateStatutReclamation']);
            Route::post('biblio/valider-retour/{id}', [BibliothecaireController::class, 'validerRetour']);
            Route::post('biblio/scan-qr-reservation', [BibliothecaireController::class, 'scanQrReservation']);
            Route::post('biblio/scan-qr-retour', [BibliothecaireController::class, 'scanQrRetour']);
            Route::get('biblio/stats', [BibliothecaireController::class, 'stats']);
            Route::post('biblio/valider-emprunt', [BiblioValidationController::class, 'validerEmpruntViaQr']);
        });

        // Réclamations (avec vérification maintenance pour non-admins)
        Route::middleware('maintenance')->group(function () {
            Route::post('reclamations', [ReclamationController::class, 'store']);
            Route::get('reclamations', [ReclamationController::class, 'index']);
            Route::put('reclamations/{id}', [ReclamationController::class, 'update']);
            Route::delete('reclamations/{id}', [ReclamationController::class, 'destroy']);
        });

        // Recherche (avec vérification maintenance pour non-admins)
        Route::middleware('maintenance')->group(function () {
            Route::get('search', [SearchController::class, 'search']);
        });

        // Étudiant (avec vérification maintenance pour non-admins)
        Route::middleware('maintenance')->group(function () {
            Route::get('etudiant/stats', [EtudiantController::class, 'stats']);
            Route::get('etudiant/recommandations', [EtudiantController::class, 'recommandations']);
        });

        // Annonces (avec vérification maintenance pour non-admins)
        Route::middleware('maintenance')->group(function () {
            Route::get('annonces', [AnnonceController::class, 'index']); // Pour les étudiants
        });
        // Broadcast accessible à tous (même en maintenance) pour vérifier le statut
        Route::get('broadcast', [AdminController::class, 'getBroadcast']); // Annonce globale (accessible à tous)
        Route::middleware(['role:prof', 'maintenance'])->group(function () {
            Route::get('mes-annonces', [AnnonceController::class, 'mesAnnonces']);
            Route::post('annonces', [AnnonceController::class, 'store']);
            Route::put('annonces/{id}', [AnnonceController::class, 'update']);
            Route::delete('annonces/{id}', [AnnonceController::class, 'destroy']);
        });
    });
});


