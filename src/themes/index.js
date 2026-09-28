import dungeon from './dungeon';
import { createThemeRegistry } from '../utils/themeRegistry';

// Drop in a theme module and its scoped CSS; templates are not registered.
const modules = import.meta.glob(['./*.js', './*/index.js', '!./index.js', '!./_*.js', '!./_*/**'], { eager: true });
import.meta.glob(['./*.css', './*/*.css', '!./_*.css', '!./_*/**'], { eager: true });
export const THEMES = createThemeRegistry(Object.fromEntries(Object.entries(modules).map(([path, module]) => [path, module.default])), dungeon);

export const THEME_LIST = Object.values(THEMES);

export const isValidTheme = (id) => Object.prototype.hasOwnProperty.call(THEMES, id);

export const getTheme = (id) => THEMES[id] ?? dungeon;
