/**
 * HAMKHAN Landing Page Interactive Scroll Logo Transition (PG-01)
 * Uses IntersectionObserver + CSS opacity/transform transitions with zero header height jump
 * and full prefers-reduced-motion support.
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
        } else {
            window.addEventListener('scroll', () => {
                setScrolled(window.scrollY > 110);
            }, { passive: true });
        }
    }

    document.addEventListener('DOMContentLoaded', initLandingScrollLogo);
})();
