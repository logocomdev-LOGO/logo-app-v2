/**
 * Options de textures murales pour le showroom.
 * Pour l'instant : color + roughness (et optionnel metal, bumpScale).
 * TODO: Ajouter plus tard les chemins vers les maps PBR (map, normalMap, roughnessMap)
 * et les charger avec useTexture dans Showroom.jsx.
 */
export const wallOptions = [
  {
    id: 'off_white',
    name: 'Blanc Cassé Texturé',
    color: '#f8f4e3',
    rough: 0.9,
  },
  {
    id: 'brick_red',
    name: 'Brique Rouge',
    color: '#8a3324',
    rough: 0.8,
    bumpScale: 0.5,
  },
  {
    id: 'concrete',
    name: 'Béton Brut',
    color: '#808080',
    rough: 0.6,
  },
  {
    id: 'wood_dark',
    name: 'Bois Foncé',
    color: '#3e2723',
    rough: 0.7,
  },
  {
    id: 'tiles_white',
    name: 'Carrelage Métro Blanc',
    color: '#f5f5f5',
    rough: 0.2,
    metal: 0.1,
  },
  {
    id: 'dark_stone',
    name: 'Ardoise Noire',
    color: '#1c1c1c',
    rough: 0.9,
  },
];

export const getWallOptionById = (id) =>
  wallOptions.find((o) => o.id === id) || wallOptions[0];
