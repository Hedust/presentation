import dungeon from './dungeon';
import studio from './studio';
import space from './space';
import debianUbuntu from './debian-ubuntu';

// Register every theme here — the theme dropdown in the Navbar
// and the stored-theme validation both read from this list.
export const THEMES = {
    [dungeon.id]: dungeon,
    [studio.id]: studio,
    [space.id]: space,
	[debianUbuntu.id]: debianUbuntu,
};

export const THEME_LIST = Object.values(THEMES);

export const isValidTheme = (id) => Object.prototype.hasOwnProperty.call(THEMES, id);

export const getTheme = (id) => THEMES[id] ?? dungeon;
