// Polices 3D converties (typeface JSON) stockées localement dans /public/fonts/
export const fontOptions = [
  {
    name: 'Montserrat Bold',
    value: 'montserrat', // ID conservé par défaut
    category: 'Sans Serif',
    url: '/fonts/Montserrat Underline_Bold.json',
  },
  {
    name: 'Arimo Bold',
    value: 'arimo',
    category: 'Sans Serif',
    url: '/fonts/Arimo_Bold.json',
  },
  {
    name: 'Work Sans Bold',
    value: 'worksans',
    category: 'Sans Serif',
    url: '/fonts/Work Sans_Bold.json',
  },
  {
    name: 'Nunito ExtraLight',
    value: 'nunito',
    category: 'Sans Serif',
    url: '/fonts/Nunito Sans 12pt ExtraLight_Regular.json',
  },
  {
    name: 'Oswald Bold',
    value: 'oswald',
    category: 'Display',
    url: '/fonts/Oswald_Bold.json',
  },
  {
    name: 'Anton',
    value: 'anton',
    category: 'Display',
    url: '/fonts/Anton_Regular.json',
  },
  {
    name: 'Bebas Neue',
    value: 'bebas',
    category: 'Display',
    url: '/fonts/Bebas Neue_Regular.json',
  },
  {
    name: 'League Gothic',
    value: 'league',
    category: 'Display',
    url: '/fonts/League Gothic_Regular.json',
  },
];

export const FONTS_MAP = fontOptions.reduce((acc, font) => {
  acc[font.value] = font.url;
  return acc;
}, {});

export const DEFAULT_FONT = 'montserrat';
