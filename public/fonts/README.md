# Polices 3D (Typeface JSON)

Pour éviter les erreurs réseau (ERR_TUNNEL_CONNECTION_FAILED, CORS), vous pouvez héberger les polices localement.

Téléchargez ces 3 fichiers et placez-les dans ce dossier :

- helvetiker_regular.typeface.json
- gentilis_regular.typeface.json  
- optimer_regular.typeface.json

Sources (à télécharger puis copier ici) :
https://github.com/mrdoob/three.js/tree/r150/examples/fonts

Ou en une commande (depuis la racine du projet) :
curl -sL "https://cdn.jsdelivr.net/gh/mrdoob/three.js@r150/examples/fonts/helvetiker_regular.typeface.json" -o public/fonts/helvetiker_regular.typeface.json
curl -sL "https://cdn.jsdelivr.net/gh/mrdoob/three.js@r150/examples/fonts/gentilis_regular.typeface.json" -o public/fonts/gentilis_regular.typeface.json
curl -sL "https://cdn.jsdelivr.net/gh/mrdoob/three.js@r150/examples/fonts/optimer_regular.typeface.json" -o public/fonts/optimer_regular.typeface.json

Ensuite, dans src/constants/fonts.js, remplacez FONTS_CDN par des chemins locaux :
const SANS_SERIF_URL = '/fonts/helvetiker_regular.typeface.json';
const SERIF_URL = '/fonts/gentilis_regular.typeface.json';
const SCRIPT_DISPLAY_URL = '/fonts/optimer_regular.typeface.json';
