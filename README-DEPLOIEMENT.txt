MISE EN LIGNE POUR QUE TOUT LE MONDE Y ACCEDE

1) EN LOCAL
- Ouvre le dossier dans le terminal
- Lance: npm install
- Puis: npm start

2) POUR LE METTRE SUR INTERNET
Tu peux l'heberger sur Render, Railway, OVH, Hostinger, un VPS, etc.

Le plus simple:
- cree un compte sur un hebergeur Node.js
- envoie tout le dossier
- ajoute les variables d'environnement:
  DISCORD_WEBHOOK_URL=ton webhook discord
  COMPANY_NAME=La Metrie Terrassement
- lance la commande:
  npm install
- puis:
  npm start

3) URL
Une fois deploye, tu auras une vraie adresse internet que tu pourras partager.

4) IMPORTANT
Le logo est deja integre dans /public/logo-carriere.png
L'image du haut est deja changee dans styles.css
