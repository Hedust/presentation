// Entrance animation shared by text, link and command slides.
export const fadeUp = (instant, quick) => ({
    initial: instant ? false : { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: instant ? 0 : quick ? 0.12 : 0.8 },
});
