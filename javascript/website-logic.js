/* =========================================
   0. THEME (LIGHT / DARK)
   The initial theme is applied by a small inline script in each page's
   <head> so there is no flash of the wrong theme before this file runs.
   ========================================= */
function applyThemeIcon(theme) {
    const icon = document.querySelector('#theme-toggle i');
    if (!icon) return;
    // Show the theme you would switch TO.
    icon.className = theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
}

function initTheme() {
    const btn = document.getElementById('theme-toggle');
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    applyThemeIcon(current);

    if (!btn) return;

    btn.addEventListener('click', () => {
        const now = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', now);
        applyThemeIcon(now);
        try {
            localStorage.setItem('theme', now);
        } catch (e) { /* localStorage unavailable */ }
    });

    // Follow the OS setting only while the visitor has not chosen explicitly.
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
        let stored = null;
        try {
            stored = localStorage.getItem('theme');
        } catch (err) { /* localStorage unavailable */ }
        if (stored) return;

        const next = e.matches ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', next);
        applyThemeIcon(next);
    });
}

document.addEventListener('DOMContentLoaded', initTheme);

/* =========================================
   0b. PROFILE PHOTO LIGHTBOX
   Only index.html has the photo and the overlay, but this file is shared by
   every page, so bail out quietly when either element is missing.
   ========================================= */
function initPhotoLightbox() {
    const trigger = document.getElementById('profile-photo');
    const box = document.getElementById('photo-lightbox');
    if (!trigger || !box) return;

    const closeBtn = box.querySelector('.photo-lightbox-close');

    function openLightbox() {
        box.hidden = false;
        document.body.style.overflow = 'hidden';
        if (closeBtn) closeBtn.focus();
    }

    function closeLightbox() {
        box.hidden = true;
        document.body.style.overflow = '';
        trigger.focus();
    }

    trigger.addEventListener('click', openLightbox);

    // The trigger is an <img role="button">, so Enter/Space have to be wired up
    // by hand. preventDefault stops Space from scrolling the page.
    trigger.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openLightbox();
        }
    });

    // Any click inside the overlay closes it, including the close button and
    // the image itself, which matches the zoom-out cursor.
    box.addEventListener('click', closeLightbox);

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !box.hidden) closeLightbox();
    });
}

document.addEventListener('DOMContentLoaded', initPhotoLightbox);

/* =========================================
   0c. COPY BIBTEX
   Only the papers/*.html pages carry these buttons; this file is shared by every
   page, so bail out quietly when none are present.
   ========================================= */
function initBibtexCopy() {
    const buttons = document.querySelectorAll('.cite-copy');
    if (!buttons.length) return;

    function legacyCopy(text) {
        // navigator.clipboard needs a secure context, so file:// and plain http
        // fall back to a throwaway textarea.
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        let ok = false;
        try {
            ok = document.execCommand('copy');
        } catch (e) {
            ok = false;
        }
        document.body.removeChild(ta);
        return ok;
    }

    buttons.forEach((btn) => {
        const label = btn.querySelector('.cite-copy-label');
        const source = document.getElementById(btn.dataset.copyTarget);
        if (!source) return;

        btn.addEventListener('click', () => {
            const text = source.textContent;

            function done(ok) {
                if (!label) return;
                const original = 'Copy';
                label.textContent = ok ? 'Copied' : 'Press Ctrl+C';
                btn.classList.toggle('is-copied', ok);
                window.setTimeout(() => {
                    label.textContent = original;
                    btn.classList.remove('is-copied');
                }, 2000);
            }

            if (navigator.clipboard && window.isSecureContext) {
                navigator.clipboard.writeText(text).then(
                    () => done(true),
                    () => done(legacyCopy(text))
                );
            } else {
                done(legacyCopy(text));
            }
        });
    });
}

document.addEventListener('DOMContentLoaded', initBibtexCopy);

/* =========================================
   0d. KEYBOARD AND SCREEN READER SUPPORT
   The thumbnails are <img> elements with a click handler, so they get the button
   role, a place in the tab order, and Enter/Space here. Icons are decorative.
   ========================================= */
function initAccessibility() {
    document.querySelectorAll('i.fas, i.fab').forEach((icon) => icon.setAttribute('aria-hidden', 'true'));

    document.querySelectorAll('.thumb').forEach((thumb) => {
        thumb.setAttribute('role', 'button');
        thumb.tabIndex = 0;
        thumb.setAttribute('aria-pressed', String(thumb.classList.contains('active')));
        thumb.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                thumb.click();
            }
        });
    });

    document.querySelectorAll('.media-toggle-btn').forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn.classList.contains('active')));
    });

    document.querySelectorAll('.carousel-container').forEach((container) => {
        const active = container.querySelector('.dot.active');
        if (active) active.setAttribute('aria-current', 'true');

        const status = document.createElement('p');
        status.className = 'carousel-status visually-hidden';
        status.setAttribute('role', 'status');
        container.appendChild(status);
    });
}

document.addEventListener('DOMContentLoaded', initAccessibility);

// Tells screen readers which project is now visible, and marks its dot.
function announceSlide(container, index) {
    const slides = container.querySelectorAll('.project-slide');
    container.querySelectorAll('.dot').forEach((dot, i) => {
        if (i === index) dot.setAttribute('aria-current', 'true');
        else dot.removeAttribute('aria-current');
    });
    const status = container.querySelector('.carousel-status');
    const title = slides[index] && slides[index].querySelector('h3');
    if (status && title) status.textContent = `Project ${index + 1} of ${slides.length}: ${title.textContent}`;
}

// 1. MINI PHOTO GALLERY SWITCHER
function switchPhoto(mainImgId, clickedThumb) {
    // Update main image
    const mainImg = document.getElementById(mainImgId);
    mainImg.src = clickedThumb.src;
    mainImg.alt = clickedThumb.alt;

    // Manage active styling
    const thumbContainer = clickedThumb.parentNode;
    const thumbs = thumbContainer.getElementsByClassName('thumb');

    for (let i = 0; i < thumbs.length; i++) {
        thumbs[i].classList.remove('active');
        thumbs[i].setAttribute('aria-pressed', 'false');
    }
    clickedThumb.classList.add('active');
    clickedThumb.setAttribute('aria-pressed', 'true');
}

// 2. MAIN SLIDE MOVER (ARROWS)
function moveSlide(carouselId, direction) {
    const container = document.getElementById(carouselId);
    const slides = container.querySelectorAll('.project-slide');
    const dots = container.querySelectorAll('.dot'); 
    
    let activeIndex = 0;

    // Find current active index
    slides.forEach((slide, index) => {
        if (slide.classList.contains('active')) {
            activeIndex = index;
            
            // NEW: Stop video on this slide before hiding it
            stopMedia(slide);

            // Hide current slide & dot
            slide.classList.remove('active');
            if (dots[index]) dots[index].classList.remove('active');
        }
    });

    // Calculate next index
    let newIndex = activeIndex + direction;
    if (newIndex >= slides.length) newIndex = 0;        
    if (newIndex < 0) newIndex = slides.length - 1;     

    // Show new slide & dot
    slides[newIndex].classList.add('active');
    if (dots[newIndex]) dots[newIndex].classList.add('active');
    announceSlide(container, newIndex);
}

// 3. DOT NAVIGATION
function currentSlide(carouselId, index) {
    const container = document.getElementById(carouselId);
    const slides = container.querySelectorAll('.project-slide');
    const dots = container.querySelectorAll('.dot');
    
    // Deactivate all
    slides.forEach(slide => {
        // NEW: Stop video if this slide was active
        if (slide.classList.contains('active')) {
            stopMedia(slide);
        }
        slide.classList.remove('active');
    });

    dots.forEach(dot => dot.classList.remove('active'));

    // Activate selected
    if (slides[index]) slides[index].classList.add('active');
    if (dots[index]) dots[index].classList.add('active');
    announceSlide(container, index);
}

// 4. HELPER: STOP MEDIA (VIDEOS & IFRAMES)
function stopMedia(slide) {
    if (!slide) return;

    // A. Pause HTML5 Videos (<video>)
    const videos = slide.querySelectorAll('video');
    videos.forEach(video => {
        video.pause();
    });

    // B. Stop YouTube/Vimeo Iframes
    // The simplest way to stop an iframe video without an API is to re-assign its source.
    const iframes = slide.querySelectorAll('iframe');
    iframes.forEach(iframe => {
        const currentSrc = iframe.src;
        iframe.src = currentSrc; 
    });
}

// Function to handle the Success Card auto-rotation
function startSuccessCarousels() {
    const carousels = document.querySelectorAll('.auto-success-card');

    carousels.forEach(carousel => {
        const slides = carousel.querySelectorAll('.success-slide');
        if (slides.length <= 1) return; // No need to rotate if only 1 image

        let currentIndex = 0;

        setInterval(() => {
            // Remove active class from current
            slides[currentIndex].classList.remove('active');

            // Calculate next index
            currentIndex = (currentIndex + 1) % slides.length;

            // Add active class to next
            slides[currentIndex].classList.add('active');
        }, 5000); 
    });
}

// Start the carousels when the page loads
document.addEventListener('DOMContentLoaded', () => {
    startSuccessCarousels();
});

function toggleUpdates() {
    const hiddenDiv = document.getElementById('older-updates');
    const btn = document.getElementById('toggle-updates-btn');

    if (hiddenDiv.style.display === "block") {
        // Hide them
        hiddenDiv.style.display = "none";
        btn.innerHTML = 'Show More <i class="fas fa-chevron-down"></i>';
    } else {
        // Show them
        hiddenDiv.style.display = "block";
        btn.innerHTML = 'Show Less <i class="fas fa-chevron-up"></i>';
    }
}

/* =========================================
   MEDIA TOGGLE LOGIC (Video <-> Images)
   ========================================= */
   function switchMediaView(btn, viewType) {
    // 1. Find the parent slide
    // We traverse up to find the '.slide-gallery' container
    const galleryContainer = btn.closest('.slide-gallery');
    
    // 2. Get the containers
    const videoView = galleryContainer.querySelector('.video-view');
    const imageView = galleryContainer.querySelector('.image-view');
    
    // 3. Get the buttons
    const btnGroup = btn.parentElement;
    const allBtns = btnGroup.querySelectorAll('.media-toggle-btn');

    // 4. RESET: Remove active class from all buttons
    allBtns.forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-pressed', 'false');
    });
    // Set clicked button to active
    btn.classList.add('active');
    btn.setAttribute('aria-pressed', 'true');

    // 5. TOGGLE LOGIC
    if (viewType === 'video') {
        // Show Video, Hide Images
        if(videoView) videoView.classList.remove('hidden-view');
        if(imageView) imageView.classList.add('hidden-view');
    } else {
        // Show Images, Hide Video
        if(imageView) imageView.classList.remove('hidden-view');
        if(videoView) videoView.classList.add('hidden-view');

        // IMPORTANT: Pause the video if we switch to images
        if(videoView) {
            const video = videoView.querySelector('video');
            const iframe = videoView.querySelector('iframe');
            if(video) video.pause();
            if(iframe) {
                // Reset src to stop youtube video
                const src = iframe.src;
                iframe.src = src; 
            }
        }
    }
}
/* =========================================
   SMOOTH SCROLL HANDLER (Desktop vs Mobile)
   ========================================= */
   function scrollToSection(sectionName) {
    // 1. Check if the mobile view is currently visible
    const mobileContainer = document.querySelector('.mobile-view-container');
    
    // We check the "display" style to see if it's block (visible) or none (hidden)
    // Note: getComputedStyle is needed because the style is set in CSS, not inline HTML
    const isMobile = window.getComputedStyle(mobileContainer).display !== 'none';

    // 2. Determine the correct ID to target
    let targetId = '';
    if (isMobile) {
        targetId = sectionName + '-mobile';
    } else {
        targetId = sectionName + '-desktop';
    }

    // 3. Find the element and scroll to it
    const targetElement = document.getElementById(targetId);
    
    if (targetElement) {
        // Use a small offset for the sticky navbar (approx 80px)
        const yOffset = -100; 
        const y = targetElement.getBoundingClientRect().top + window.pageYOffset + yOffset;

        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({top: y, behavior: reduceMotion ? 'auto' : 'smooth'});

        // Move keyboard focus too, so the next Tab continues from this section.
        targetElement.tabIndex = -1;
        targetElement.focus({ preventScroll: true });
    } else {
        console.error("Could not find section:", targetId);
    }
}

document.addEventListener("DOMContentLoaded", function() {
    initLazyMedia();
});

function initLazyMedia() {
    const isMobile = window.innerWidth <= 900; // Matches your CSS breakpoint
    
    let targetContainer;
    
    if (isMobile) {
        // We are on mobile: Only load mobile videos
        //console.log("Mobile detected: Loading mobile assets...");
        targetContainer = document.querySelector('.mobile-view-container');
    } else {
        // We are on desktop: Only load desktop videos
        //console.log("Desktop detected: Loading desktop assets...");
        targetContainer = document.querySelector('.desktop-view-container');
    }

    if (!targetContainer) return;

    // 1. Find all lazy videos/iframes INSIDE the active view
    const lazyElements = targetContainer.querySelectorAll('.lazy-media');

    lazyElements.forEach(el => {
        // A. Handle Videos
        if (el.tagName === 'VIDEO') {
            const source = el.querySelector('source');
            if (source && source.dataset.src) {
                source.src = source.dataset.src; // Swap data-src to src
                el.load(); // Tell browser to load it now
                
                // Optional: Autoplay if it's meant to be autoplay
                // (Only works if video is muted)
                //el.play().catch(e => console.log("Autoplay blocked:", e));
            }
        } 
        // B. Handle Iframes (YouTube)
        else if (el.tagName === 'IFRAME') {
            if (el.dataset.src) {
                el.src = el.dataset.src;
            }
        }
    });
}