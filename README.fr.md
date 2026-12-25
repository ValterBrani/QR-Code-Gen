# QR Code Generator

[Read in English](README.md)

Créez un code QR pour un lien, un réseau Wi-Fi ou un contact. Il est dessiné à sa vraie taille d'impression, et relu automatiquement pour vérifier qu'il fonctionne.

**[Ouvrir QR Code Generator](https://qr-code.sacic.me/)**

![Un formulaire à gauche ; à droite, le code QR sur un tapis de coupe dont chaque carreau fait un centimètre](docs/screenshot.png)

## Ce que ça fait

- **Trois sortes de codes :** un lien ou du texte, un réseau Wi-Fi, une carte de contact. Les accents, les emojis et les autres alphabets fonctionnent.
- **Dessiné pendant que vous écrivez.** Ce que vous téléchargez est toujours ce que vous voyez.
- **Testé automatiquement.** La page scanne chaque code et vous avertit si le résultat diffère de ce que vous avez écrit, ou si les couleurs sont risquées.
- **Vraie taille.** Choisissez la largeur imprimée : chaque carreau du tapis fait un centimètre. La page estime la distance de lecture et vous avertit quand le code est trop petit.
- **Export :** SVG à la largeur imprimée, PNG et JPG jusqu'à 2400 px, copie, ou impression directe à la bonne taille.
- **Options :** les couleurs, et la quantité de dommages que le code peut subir.

La distance de lecture est une règle approximative : environ dix fois la largeur d'un code ordinaire, moins pour un code dense. Testez une copie imprimée avant d'en faire cent.

L'interface est en anglais.

## Vie privée

Les mots de passe Wi-Fi et les contacts restent dans la page. Sa Content Security Policy bloque toute requête sortante, les librairies sont incluses dans le dépôt, et seul votre choix de thème est enregistré.

Un code QR n'est pas chiffré : toute personne qui scanne un code Wi-Fi peut lire le mot de passe.

## L'utiliser localement

```bash
git clone https://github.com/ValterBrani/QR-Code-Gen.git
```

Ouvrez ensuite `index.html`. Il n'y a rien à compiler.

| Fichier | Rôle |
| --- | --- |
| `js/payload.js` | Formats du texte, du Wi-Fi et des contacts |
| `js/code.js` | Construit, dessine et relit le code |
| `js/script.js` | La page |
| `vendor/` | [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) et [jsQR](https://github.com/cozmo/jsQR) |

Lancez les tests avec Node 22 ou plus récent :

```bash
node --test
```

## Agent expert QR

[`.github/agents/qr-expert.agent.md`](.github/agents/qr-expert.agent.md) est un prompt pour Copilot Chat, pour des revues centrées sur les codes QR.

## Licence

[MIT](LICENSE). Les librairies gardent leur propre licence, indiquée dans [`vendor/`](vendor/README.md). La police Barlow est sous [licence SIL Open Font](fonts/OFL.txt).

QR Code est une marque déposée de DENSO WAVE INCORPORATED.
