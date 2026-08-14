export const color = {
  primary: '#0B5D57',
  ink: '#14211F',
  muted: '#51605D',
  surface: '#F1F6F5',
  tint: '#E3F1EF',
  mint: '#CFE6E2',
  line: '#DDE5E3',
  grabber: '#B4C0BD',
  idle: '#9AA8A5',
  yellow: '#FFC83D',
  pink: '#F6D5E4',
  heart: '#FF4D5E',
  alert: '#D92D3A',
  white: '#FFFFFF',
};

/** Days cycle through these on the map and in lists. */
const days = [
  { fill: color.primary, ink: color.white },
  { fill: color.yellow, ink: color.ink },
  { fill: '#B3266B', ink: color.white },
  { fill: '#2F5FB3', ink: color.white },
  { fill: '#C4571B', ink: color.white },
];
export const dayColor = (day: number) => days[(day - 1) % days.length];

export const font = {
  400: 'Figtree_400Regular',
  500: 'Figtree_500Medium',
  600: 'Figtree_600SemiBold',
  700: 'Figtree_700Bold',
  title: 'BricolageGrotesque_700Bold',
  script: 'ComforterBrush_400Regular',
  logo: 'Poppins_700Bold',
};

export const shadow = {
  round: { boxShadow: '0 2px 8px rgba(20,33,31,0.18)' },
  sheet: { boxShadow: '0 -4px 20px rgba(20,33,31,0.12)' },
  card: { boxShadow: '0 6px 18px rgba(20,60,70,0.10)' },
};
