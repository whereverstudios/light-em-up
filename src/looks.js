// One controller for the whole site: the 3D cabin, the page strands and the photo tool all read this.
export const LOOKS = {
  warm:    { name: 'Warm White',   colors: ['#ffab4a'] },
  classic: { name: 'Classic C9',   colors: ['#ff1d14', '#ffa01e', '#12c04c', '#1c6cff', '#ff5a0a'] },
  candy:   { name: 'Candy Cane',   colors: ['#ff1a14', '#fff1dc'] },
  rainbow: { name: 'Full Spectrum',colors: ['#21d94a', '#b6e01c', '#ffb01e', '#ff2f8e', '#b02bff', '#4a4dff', '#12a5ff'], sweep: true },
  ice:     { name: 'Blue Ice',     colors: ['#dcecff', '#2f8cff', '#7fd0ff'] },
  alpen:   { name: 'Alpenglow',    colors: ['#ff5a1e', '#ff2f6a', '#b52cff', '#ff8f2a'], sweep: true },
  fourth:  { name: 'Fourth of July',colors: ['#ff1a1a', '#ffffff', '#2050ff'] },
  spooky:  { name: 'Halloween',    colors: ['#ff6a00', '#8f1cff'] },
};
export const PATTERNS = { steady: 'Steady', chase: 'Chase', twinkle: 'Twinkle', breathe: 'Breathe', wave: 'Wave' };
export const SYSTEMS = { ever: 'EverLights', govee: 'Govee', c9: 'Classic C9' };
