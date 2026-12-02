window.HELP_IMPROVE_VIDEOJS = false;

// More Works Dropdown Functionality
function toggleMoreWorks() {
    const dropdown = document.getElementById('moreWorksDropdown');
    const button = document.querySelector('.more-works-btn');
    
    if (!dropdown || !button) return;
    if (dropdown.classList.contains('show')) {
        dropdown.classList.remove('show');
        button.classList.remove('active');
    } else {
        dropdown.classList.add('show');
        button.classList.add('active');
    }
}

// Close dropdown when clicking outside
document.addEventListener('click', function(event) {
    const container = document.querySelector('.more-works-container');
    const dropdown = document.getElementById('moreWorksDropdown');
    const button = document.querySelector('.more-works-btn');
    
    if (container && dropdown && button && !container.contains(event.target)) {
        dropdown.classList.remove('show');
        button.classList.remove('active');
    }
});

// Close dropdown on escape key
document.addEventListener('keydown', function(event) {
    if (event.key === 'Escape') {
        const dropdown = document.getElementById('moreWorksDropdown');
        const button = document.querySelector('.more-works-btn');
        if (dropdown && button) {
            dropdown.classList.remove('show');
            button.classList.remove('active');
        }
    }
});

// Copy BibTeX to clipboard
function copyBibTeX() {
    const bibtexElement = document.getElementById('bibtex-code');
    const button = document.querySelector('.copy-bibtex-btn');
    if (!bibtexElement || !button) return;
    const copyText = button.querySelector('.copy-text');
    
    if (bibtexElement) {
        navigator.clipboard.writeText(bibtexElement.textContent).then(function() {
            // Success feedback
            button.classList.add('copied');
            copyText.textContent = 'Cop';
            
            setTimeout(function() {
                button.classList.remove('copied');
                copyText.textContent = 'Copy';
            }, 2000);
        }).catch(function(err) {
            console.error('Failed to copy: ', err);
            // Fallback for older browsers
            const textArea = document.createElement('textarea');
            textArea.value = bibtexElement.textContent;
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            
            button.classList.add('copied');
            copyText.textContent = 'Cop';
            setTimeout(function() {
                button.classList.remove('copied');
                copyText.textContent = 'Copy';
            }, 2000);
        });
    }
}

// Scroll to top functionality
function scrollToTop() {
    window.scrollTo({
        top: 0,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
    });
}

// Show/hide scroll to top button
window.addEventListener('scroll', function() {
    const scrollButton = document.querySelector('.scroll-to-top');
    if (!scrollButton) return;
    if (window.pageYOffset > 300) {
        scrollButton.classList.add('visible');
    } else {
        scrollButton.classList.remove('visible');
    }
});

// Video carousel autoplay when in view
function setupVideoCarouselAutoplay() {
    const carouselVideos = document.querySelectorAll('.results-carousel video');
    
    if (carouselVideos.length === 0) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            const video = entry.target;
            if (entry.isIntersecting) {
                // Video is in view, play it
                video.play().catch(e => {
                    // Autoplay failed, probably due to browser policy
                    console.log('Autoplay prevented:', e);
                });
            } else {
                // Video is out of view, pause it
                video.pause();
            }
        });
    }, {
        threshold: 0.5 // Trigger when 50% of the video is visible
    });
    
    const observedVideos = new Set();
    const watchVideos = function() {
        const currentVideos = new Set(document.querySelectorAll('.results-carousel video'));
        observedVideos.forEach(video => {
            if (!currentVideos.has(video)) {
                observer.unobserve(video);
                video.pause();
                observedVideos.delete(video);
            }
        });
        currentVideos.forEach(video => {
            if (!observedVideos.has(video)) {
                observer.observe(video);
                observedVideos.add(video);
            }
        });
    };
    watchVideos();
    // Infinite mode creates video clones; watch panes added after initialization too.
    const carouselElement = document.getElementById('task-carousel');
    if (carouselElement) {
        new MutationObserver(watchVideos).observe(carouselElement, {childList: true, subtree: true});
    }
}

document.addEventListener('DOMContentLoaded', function() {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (typeof bulmaCarousel !== 'undefined') {
        const carouselElement = document.getElementById('task-carousel');
        // Disable the no-JavaScript grid before the plugin measures its wrapper.
        // Otherwise its single wrapper occupies one grid track and slides are undersized.
        if (carouselElement) carouselElement.classList.add('is-ready');
        const carousels = bulmaCarousel.attach('#task-carousel', {
            slidesToScroll: 1,
            slidesToShow: 3,
            loop: false,
            infinite: true,
            autoplay: !reducedMotion,
            autoplaySpeed: 15000,
            pauseOnHover: true,
            keyNavigation: false,
            breakpoints: [
                {changePoint: 600, slidesToShow: 1, slidesToScroll: 1},
                {changePoint: 900, slidesToShow: 2, slidesToScroll: 1}
            ]
        });
        const carousel = carousels[0];
        const pauseButton = document.getElementById('carousel-pause');
        if (!carousel && carouselElement) carouselElement.classList.remove('is-ready');
        if (carousel && pauseButton) {
            let paused = reducedMotion;
            const navigationControls = '.slider-page, .slider-navigation-previous, .slider-navigation-next';
            const syncNavigation = function() {
                // Infinite wrapping can produce a negative index before the transition ends.
                const {next, length} = carousel.state;
                const activeIndex = ((next % length) + length) % length;
                carouselElement.querySelectorAll('.slider-page').forEach(function(page) {
                    const index = Number(page.dataset.index);
                    const active = index === activeIndex;
                    page.classList.toggle('is-active', active);
                    page.setAttribute('aria-current', String(active));
                    page.setAttribute('aria-label', 'Show task column ' + (index + 1));
                });
                carouselElement.querySelectorAll('.slider-navigation-previous, .slider-navigation-next').forEach(function(arrow) {
                    const previous = arrow.classList.contains('slider-navigation-previous');
                    arrow.setAttribute('aria-label', previous ? 'Previous task column' : 'Next task column');
                });
                carouselElement.querySelectorAll(navigationControls).forEach(function(control) {
                    control.setAttribute('role', 'button');
                    control.setAttribute('tabindex', '0');
                });
            };
            carousel.on('show', syncNavigation);
            // The carousel redraws its dots when the viewport changes.
            const syncAfterResize = function() { requestAnimationFrame(syncNavigation); };
            window.addEventListener('resize', syncAfterResize);
            window.addEventListener('orientationchange', syncAfterResize);
            syncNavigation();
            carouselElement.addEventListener('keydown', function(event) {
                if (!event.target.matches(navigationControls) || (event.key !== 'Enter' && event.key !== ' ')) return;
                event.preventDefault();
                if (!event.repeat) event.target.click();
            });

            const applyPauseState = function() {
                // The carousel also checks this option when restarting on mouse leave or tab return.
                const focused = document.activeElement;
                const mediaFocused = carouselElement.contains(focused) && focused.matches('video');
                carousel.options.autoplay = !paused && !mediaFocused;
                if (!carousel.options.autoplay || document.hidden) carousel.stop();
                else carousel.start();
                pauseButton.textContent = paused ? 'Resume rotation' : 'Pause rotation';
                pauseButton.setAttribute('aria-pressed', String(paused));
            };
            applyPauseState();
            pauseButton.addEventListener('click', function() {
                paused = !paused;
                applyPauseState();
            });
            // Focus on a video pauses movement until focus leaves the video.
            carouselElement.addEventListener('focusin', applyPauseState);
            carouselElement.addEventListener('focusout', function() { requestAnimationFrame(applyPauseState); });
            // Also cover manual Resume after reduced-motion initialization, when
            // the template did not bind its own autoplay visibility listener.
            document.addEventListener('visibilitychange', applyPauseState);
        }
    }
    setupVideoCarouselAutoplay();
});
