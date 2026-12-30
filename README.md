# Assistant piano

Page web pour jouer du piano par accords, sans lire le solfège. Elle marche sur téléphone Android, ordinateur et casque Quest.

- Main gauche en octave (quinte facultative), mélodie en bleu du plus foncé au plus clair, notes de la gamme en vert clair.
- Partitions : Guitar Pro (.gp3 à .gp8), MusicXML, MIDI, PDF de tablature Ultimate Guitar ou MuseScore, grilles d'accords collées.
- Un groupe accompagne et attend le pianiste.
- Réalité augmentée sur Quest : les couleurs se posent sur les vraies touches. Quatre musiciens grandeur nature jouent autour du piano, dans la vraie pièce ou dans une salle de concert virtuelle. Le téléphone ou l'ordinateur relié au piano sert de relais.

À ouvrir dans Chrome (Android, ordinateur) ou dans le navigateur du Quest. Les partitions ajoutées restent sur l'appareil, elles ne sont pas dans ce dépôt.

## Fichiers

`app.js` la page, `score.js` la lecture des partitions, `band.js` le groupe et le suivi, `link.js` le relais, `xr.js` la réalité augmentée, `musiciens.js` les musiciens et leurs gestes, `salle.js` la salle de concert.

## Bibliothèques (dossier vendor)

alphaTab (MPL-2.0), PDF.js (Apache-2.0), PeerJS (MIT), three.js (MIT), sons Sonivox (Apache-2.0).

Personnages (dossiers musiciens et salle) : Microsoft Rocketbox, licence MIT, Copyright (c) 2020 Microsoft. Fichiers convertis et allégés.
