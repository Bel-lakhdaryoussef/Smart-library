<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Réservation Bibliothèque - Emprunt #{{ $emprunt->id }}</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: 'DejaVu Sans', Arial, sans-serif;
            font-size: 12px;
            color: #333;
            line-height: 1.6;
            padding: 20px;
            background: #fff;
        }
        
        .header {
            text-align: center;
            border-bottom: 3px solid #4F46E5;
            padding-bottom: 15px;
            margin-bottom: 25px;
        }
        
        .header h1 {
            color: #4F46E5;
            font-size: 24px;
            margin-bottom: 5px;
        }
        
        .header .subtitle {
            color: #666;
            font-size: 14px;
        }
        
        .container {
            max-width: 800px;
            margin: 0 auto;
        }
        
        .qr-section {
            text-align: center;
            margin: 30px 0;
            padding: 20px;
            background: #f9fafb;
            border-radius: 8px;
            border: 2px dashed #4F46E5;
        }
        
        .qr-code {
            margin: 15px auto;
            display: inline-block;
            padding: 10px;
            background: white;
            border-radius: 8px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
        }
        
        .qr-code img {
            max-width: 250px;
            height: auto;
        }
        
        .info-section {
            margin: 25px 0;
        }
        
        .info-box {
            background: #f9fafb;
            border-left: 4px solid #4F46E5;
            padding: 15px;
            margin-bottom: 15px;
            border-radius: 4px;
        }
        
        .info-box h3 {
            color: #4F46E5;
            font-size: 16px;
            margin-bottom: 10px;
            display: flex;
            align-items: center;
            gap: 8px;
        }
        
        .info-row {
            display: flex;
            justify-content: space-between;
            padding: 8px 0;
            border-bottom: 1px solid #e5e7eb;
        }
        
        .info-row:last-child {
            border-bottom: none;
        }
        
        .info-label {
            font-weight: bold;
            color: #555;
            width: 40%;
        }
        
        .info-value {
            color: #333;
            width: 60%;
            text-align: right;
        }
        
        .json-section {
            margin-top: 30px;
            padding: 15px;
            background: #1f2937;
            border-radius: 8px;
            color: #e5e7eb;
        }
        
        .json-section h3 {
            color: #60a5fa;
            margin-bottom: 10px;
            font-size: 14px;
        }
        
        .json-content {
            font-family: 'Courier New', monospace;
            font-size: 10px;
            background: #111827;
            padding: 15px;
            border-radius: 4px;
            overflow-x: auto;
            white-space: pre-wrap;
            word-wrap: break-word;
            max-height: 200px;
            overflow-y: auto;
        }
        
        .footer {
            margin-top: 40px;
            padding-top: 20px;
            border-top: 2px solid #e5e7eb;
            text-align: center;
            color: #666;
            font-size: 10px;
        }
        
        .badge {
            display: inline-block;
            padding: 4px 12px;
            border-radius: 12px;
            font-size: 11px;
            font-weight: bold;
            margin-left: 10px;
        }
        
        .badge-success {
            background: #10b981;
            color: white;
        }
        
        .badge-warning {
            background: #f59e0b;
            color: white;
        }
        
        .warning-box {
            background: #fef3c7;
            border: 2px solid #f59e0b;
            border-radius: 8px;
            padding: 15px;
            margin: 20px 0;
        }
        
        .warning-box p {
            color: #92400e;
            font-weight: bold;
            margin: 0;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>RESERVATION BIBLIOTHEQUE</h1>
            <div class="subtitle">Document de réservation officiel</div>
        </div>
        
        <div class="qr-section">
            <h2 style="color: #4F46E5; margin-bottom: 15px;">Code QR de Réservation</h2>
            <p style="color: #666; margin-bottom: 15px; font-size: 11px;">
                Présentez ce code QR au bibliothécaire pour valider votre emprunt
            </p>
            <div class="qr-code">
                @if($qrCodePath)
                    {{-- Utiliser l'image en base64 directement pour éviter les problèmes avec GD --}}
                    <img src="{{ $qrCodePath }}" alt="QR Code Réservation" style="max-width: 250px; height: auto; display: block; margin: 0 auto;" />
                @else
                    <p style="color: #ef4444;">QR Code non disponible</p>
                @endif
            </div>
            <p style="color: #666; margin-top: 10px; font-size: 10px;">
                ID Emprunt: <strong>#{{ $emprunt->id }}</strong>
            </p>
        </div>
        
        <div class="warning-box">
            <p><strong>Important :</strong> Conservez ce document jusqu'à la validation de votre emprunt par le bibliothécaire.</p>
        </div>
        
        <div class="info-section">
            <div class="info-box">
                <h3>Informations Étudiant</h3>
                <div class="info-row">
                    <span class="info-label">Nom complet :</span>
                    <span class="info-value">{{ $emprunt->etudiant->name }}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">Email :</span>
                    <span class="info-value">{{ $emprunt->etudiant->email }}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">ID Étudiant :</span>
                    <span class="info-value">#{{ $emprunt->etudiant_id }}</span>
                </div>
            </div>
            
            <div class="info-box">
                <h3>Informations Livre</h3>
                <div class="info-row">
                    <span class="info-label">Titre :</span>
                    <span class="info-value">{{ $emprunt->livre->titre }}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">Auteur :</span>
                    <span class="info-value">{{ $emprunt->livre->auteur }}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">ISBN :</span>
                    <span class="info-value">{{ $emprunt->livre->isbn }}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">ID Livre :</span>
                    <span class="info-value">#{{ $emprunt->livre_id }}</span>
                </div>
            </div>
            
            <div class="info-box">
                <h3>Dates d'Emprunt</h3>
                <div class="info-row">
                    <span class="info-label">Date d'emprunt :</span>
                    <span class="info-value">{{ $emprunt->date_emprunt->format('d/m/Y') }}</span>
                </div>
                <div class="info-row">
                    <span class="info-label">Date de retour prévue :</span>
                    <span class="info-value">
                        {{ $emprunt->date_retour_prevue->format('d/m/Y') }}
                        @if($emprunt->date_retour_prevue->isPast())
                            <span class="badge badge-warning">RETARD</span>
                        @else
                            <span class="badge badge-success">EN COURS</span>
                        @endif
                    </span>
                </div>
                <div class="info-row">
                    <span class="info-label">Durée :</span>
                    <span class="info-value">{{ $emprunt->date_emprunt->diffInDays($emprunt->date_retour_prevue) }} jours</span>
                </div>
                <div class="info-row">
                    <span class="info-label">Statut :</span>
                    <span class="info-value">
                        @if($emprunt->statut === 'en_attente_validation')
                            <span class="badge badge-warning">EN ATTENTE DE VALIDATION</span>
                        @elseif($emprunt->statut === 'en_cours')
                            <span class="badge badge-success">EN COURS</span>
                        @elseif($emprunt->statut === 'retard')
                            <span class="badge badge-warning">RETARD</span>
                        @else
                            {{ strtoupper($emprunt->statut) }}
                        @endif
                    </span>
                </div>
            </div>
        </div>
        
        <div class="json-section">
            <h3>Données JSON du QR Code</h3>
            <div class="json-content">{{ $jsonData }}</div>
        </div>
        
        <div class="footer">
            <p>Document généré le {{ now()->format('d/m/Y à H:i:s') }}</p>
            <p>Ce document est valide uniquement pour l'emprunt #{{ $emprunt->id }}</p>
            <p style="margin-top: 10px;">Bibliothèque Universitaire - Système de Gestion</p>
        </div>
    </div>
</body>
</html>

