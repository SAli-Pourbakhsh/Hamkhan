/**
 * HAMKHAN Landing Page Interactive Scroll Logo Transition (PG-01)
 * Uses IntersectionObserver + passive scroll sync + CSS opacity/transform transitions
 * with zero header height jump and full prefers-reduced-motion support.
 */
(function () {
    function initLandingScrollLogo() {
        const nav = document.getElementById('hkLandingNav');
        const sentinel = document.getElementById('hkHeroLogoSentinel');
        const heroLogo = document.getElementById('hkHeroBrandLogo');
        if (!nav || !sentinel || !heroLogo) return;

        function setScrolled(scrolled) {
            nav.classList.toggle('is-scrolled', scrolled);
            heroLogo.classList.toggle('is-hidden', scrolled);
        }

        function syncFromRect() {
            const rect = sentinel.getBoundingClientRect();
            setScrolled(rect.bottom <= 72);
        }

        if ('IntersectionObserver' in window) {
            const observer = new IntersectionObserver(
                (entries) => {
                    entries.forEach(entry => {
                        setScrolled(!entry.isIntersecting);
                    });
                },
                {
                    root: null,
                    rootMargin: '-64px 0px 0px 0px',
                    threshold: 0.15
                }
            );
            observer.observe(sentinel);
        }

        window.addEventListener('scroll', syncFromRect, { passive: true });
        syncFromRect();
    }

    document.addEventListener('DOMContentLoaded', initLandingScrollLogo);
})();
