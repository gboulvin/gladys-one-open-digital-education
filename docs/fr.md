# ONE / Open Digital Education

ENT primaire en France : cahier de liaison, messages et agenda, lus depuis la plateforme ONE / Open Digital Education. Cloud uniquement.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique des intégrations externes.
2. Cherchez **ONE / Open Digital Education** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration** et renseignez :

- **Adresse de l'ENT** : l'adresse de votre ENT, commençant par `https://`.
- **Identifiant** et **Mot de passe** : ceux du compte parent. Le mot de passe est conservé par Gladys et jamais écrit dans les logs.
- **Intervalle de rafraîchissement** : fréquence de lecture (5 minutes minimum, 15 par défaut).

Cliquez sur **Tester la connexion** : un message de succès affiche les compteurs non lus.

## Utilisation

Créez l'appareil **ONE school portal** depuis l'onglet de découverte. Il a quatre valeurs en lecture seule : messages non lus, mots du cahier de liaison non lus, événements du jour et prochain événement de l'agenda.

## Scènes et tableaux de bord

- **Déclencheurs** : _Nouveau mot du cahier de liaison_ (filtre par auteur ; variables : titre, auteur, date) et _Nouveau message non lu_ (variable : nombre de non lus). Les mots déjà présents au démarrage ne déclenchent rien.
- **Action** : _Actualiser les données scolaires_ lit l'ENT tout de suite et renvoie les trois compteurs.
- **Widget** : _Vue d'ensemble scolaire_ affiche les compteurs en direct, les prochains événements et un bouton d'actualisation.

## Bon à savoir

La plateforme est lue par les mêmes pages web que le site des parents. Toutes les écoles n'activent pas toutes les applications : une application absente compte simplement pour zéro. Si l'ENT refuse la connexion, le badge de connexion passe au rouge.
