export function createThemeRegistry(modules, fallback, warn = console.warn) {
    const themes = Object.create(null);
    themes[fallback.id] = fallback;
    for (const [file, theme] of Object.entries(modules).sort(([a], [b]) => a.localeCompare(b))) {
        if (theme === fallback) continue;
        if (!theme || typeof theme.id !== 'string' || !/^[a-z][a-z0-9-]*$/.test(theme.id) || typeof theme.label !== 'string' || !theme.label.trim()) {
            warn(`Ignoring theme ${file}: provide a valid id and label.`);
            continue;
        }
        if (themes[theme.id]) {
            warn(`Ignoring theme ${file}: duplicate id "${theme.id}".`);
            continue;
        }
        themes[theme.id] = { ...fallback, ...theme, icons: { ...fallback.icons, ...theme.icons, slideTypes: { ...fallback.icons?.slideTypes, ...theme.icons?.slideTypes } } };
    }
    return themes;
}
