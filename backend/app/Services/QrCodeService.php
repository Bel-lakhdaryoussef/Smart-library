<?php

namespace App\Services;

use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class QrCodeService
{
    /**
     * Génère un QR code en utilisant une API externe ou une bibliothèque alternative
     * Pour l'instant, on génère juste les données et on laisse le frontend générer le QR
     */
    public static function generateQrData(array $data): array
    {
        return [
            'data' => $data,
            'token' => Str::random(32),
            'timestamp' => now()->toIso8601String(),
        ];
    }

    /**
     * Génère l'URL du QR code via une API externe
     * Utilise api.qrserver.com (gratuit et fiable)
     * 
     * @param array|string $data Les données à encoder dans le QR code (tableau ou chaîne)
     * @return string L'URL pour générer le QR code
     */
    public static function generateQrCodeUrl(array|string $data): string
    {
        // Si c'est un tableau, encoder en JSON
        if (is_array($data)) {
            $jsonData = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
            
            if ($jsonData === false) {
                \Log::error("Erreur lors de l'encodage JSON pour le QR code");
                throw new \RuntimeException("Impossible d'encoder les données en JSON pour le QR code");
            }
            
            $dataToEncode = $jsonData;
        } else {
            // Si c'est déjà une chaîne, l'utiliser directement
            $dataToEncode = $data;
        }
        
        // Encoder pour l'URL (urlencode pour éviter les problèmes de caractères spéciaux)
        $encodedData = urlencode($dataToEncode);
        
        // Taille du QR code (400x400 pixels pour une bonne lisibilité)
        $size = 400;
        
        // Utiliser l'API publique gratuite qrserver.com
        // Format: https://api.qrserver.com/v1/create-qr-code/?size=SIZExSIZE&data=DATA
        $url = "https://api.qrserver.com/v1/create-qr-code/?size={$size}x{$size}&data={$encodedData}&format=png";
        
        \Log::debug("URL QR code générée (longueur: " . strlen($url) . "): " . substr($url, 0, 200));
        
        return $url;
    }

    /**
     * Télécharge le QR code depuis l'API externe et le sauvegarde dans le storage
     * 
     * @param string $url L'URL de l'API pour générer le QR code
     * @param string $savePath Le chemin de sauvegarde (relatif au disk 'public')
     * @return bool True si le téléchargement et la sauvegarde ont réussi
     */
    public static function downloadAndSaveQrCode(string $url, string $savePath): bool
    {
        try {
            \Log::info("Téléchargement QR code depuis: " . substr($url, 0, 150));
            
            $qrContent = null;
            $httpCode = 0;
            
            // Utiliser curl si disponible (plus fiable)
            if (function_exists('curl_init')) {
                $ch = curl_init($url);
                curl_setopt_array($ch, [
                    CURLOPT_RETURNTRANSFER => true,
                    CURLOPT_FOLLOWLOCATION => true,
                    CURLOPT_TIMEOUT => 30,
                    CURLOPT_CONNECTTIMEOUT => 15,
                    CURLOPT_SSL_VERIFYPEER => false, // Pour les API publiques
                    CURLOPT_SSL_VERIFYHOST => false,
                    CURLOPT_USERAGENT => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                    CURLOPT_HTTPHEADER => [
                        'Accept: image/png,image/*,*/*',
                    ],
                ]);
                
                $qrContent = curl_exec($ch);
                $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
                $error = curl_error($ch);
                curl_close($ch);
                
                if ($error) {
                    \Log::error("Erreur cURL lors du téléchargement QR code: {$error}");
                    return false;
                }
                
                if ($httpCode !== 200) {
                    \Log::warning("Échec du téléchargement QR code: HTTP $httpCode, URL: " . substr($url, 0, 150));
                    return false;
                }
                
                if ($qrContent === false || empty($qrContent)) {
                    \Log::warning("QR code téléchargé vide ou invalide");
                    return false;
                }
            } else {
                // Fallback sur file_get_contents
                $context = stream_context_create([
                    'http' => [
                        'timeout' => 30,
                        'ignore_errors' => true,
                        'user_agent' => 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                        'method' => 'GET',
                        'header' => 'Accept: image/png,image/*,*/*',
                    ],
                ]);
                
                $qrContent = @file_get_contents($url, false, $context);
                
                if ($qrContent === false || empty($qrContent)) {
                    \Log::warning("Échec du téléchargement QR code avec file_get_contents, URL: " . substr($url, 0, 150));
                    return false;
                }
            }

            // Vérifier la taille minimale (un QR code PNG fait au moins quelques KB)
            if (strlen($qrContent) < 500) {
                \Log::warning("QR code téléchargé trop petit (" . strlen($qrContent) . " bytes), probablement une erreur ou une page HTML");
                return false;
            }
            
            // Vérifier que c'est bien une image PNG (signature PNG: \x89PNG\r\n\x1a\n)
            $pngSignature = "\x89PNG\r\n\x1a\n";
            $jpegSignature = "\xFF\xD8\xFF";
            
            $isPng = substr($qrContent, 0, 8) === $pngSignature;
            $isJpeg = substr($qrContent, 0, 3) === $jpegSignature;
            
            if (!$isPng && !$isJpeg) {
                // Vérifier si c'est du HTML (erreur de l'API)
                if (stripos($qrContent, '<html') !== false || stripos($qrContent, '<!DOCTYPE') !== false) {
                    \Log::error("L'API a retourné du HTML au lieu d'une image. Contenu: " . substr($qrContent, 0, 200));
                    return false;
                }
                
                \Log::warning("Le contenu téléchargé ne semble pas être une image PNG/JPEG valide (signature: " . bin2hex(substr($qrContent, 0, 8)) . ")");
                // Continuer quand même, parfois l'API retourne l'image dans un format différent
            }

            // S'assurer que le dossier existe
            $directory = dirname($savePath);
            if (!Storage::disk('public')->exists($directory)) {
                Storage::disk('public')->makeDirectory($directory, 0755, true);
            }

            // Sauvegarder le fichier
            $saved = Storage::disk('public')->put($savePath, $qrContent);
            
            if ($saved) {
                $fileSize = Storage::disk('public')->size($savePath);
                \Log::info("QR code sauvegardé avec succès: {$savePath} ({$fileSize} bytes, type: " . ($isPng ? 'PNG' : ($isJpeg ? 'JPEG' : 'inconnu')) . ")");
                return true;
            } else {
                \Log::error("Échec de la sauvegarde du QR code: {$savePath}");
                return false;
            }
        } catch (\Exception $e) {
            \Log::error('Erreur lors du téléchargement du QR code: ' . $e->getMessage());
            \Log::error('Stack trace: ' . $e->getTraceAsString());
            return false;
        }
    }
}

