/* Small progressive enhancements. Content and links work without JavaScript. */
(() => {
    'use strict';
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const behavior = () => reduced.matches ? 'auto' : 'smooth';

    const motionButton = document.querySelector('[data-motion-toggle]');
    let motionPaused = false;
    try { motionPaused = localStorage.getItem('jenny-motion-paused') === 'true'; } catch (_) { /* Private browsing can deny storage. */ }
    function updateMotion() {
        document.documentElement.classList.toggle('is-motion-paused', motionPaused || reduced.matches);
        if (!motionButton) return;
        motionButton.hidden = false;
        motionButton.textContent = reduced.matches ? 'Motion reduced' : motionPaused ? 'Enable animations' : 'Pause animations';
        motionButton.setAttribute('aria-pressed', String(motionPaused || reduced.matches));
        motionButton.disabled = reduced.matches;
    }
    motionButton?.addEventListener('click', () => {
        motionPaused = !motionPaused;
        try { localStorage.setItem('jenny-motion-paused', String(motionPaused)); } catch (_) { /* Setting still applies for this visit. */ }
        updateMotion();
    });
    reduced.addEventListener('change', updateMotion);
    updateMotion();

    document.querySelectorAll('[data-carousel]').forEach(carousel => {
        const track = carousel.querySelector('[data-carousel-track]');
        const slides = Array.from(track.children);
        const previous = carousel.querySelector('[data-previous]');
        const next = carousel.querySelector('[data-next]');
        const count = carousel.querySelector('[data-count]');
        if (!slides.length) return;
        carousel.querySelector('[data-carousel-controls]').hidden = false;
        let active = 0;
        function update() {
            const center = track.scrollLeft + track.clientWidth / 2;
            let closest = Infinity;
            slides.forEach((slide, index) => {
                const distance = Math.abs(slide.offsetLeft - track.offsetLeft + slide.offsetWidth / 2 - center);
                if (distance < closest) { closest = distance; active = index; }
            });
            previous.disabled = track.scrollLeft <= 2;
            next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
            count.textContent = `${active + 1} / ${slides.length}`;
        }
        function go(delta) {
            const target = slides[Math.max(0, Math.min(slides.length - 1, active + delta))];
            track.scrollTo({left: target.offsetLeft - track.offsetLeft - (track.clientWidth - target.offsetWidth) / 2, behavior: behavior()});
        }
        previous.addEventListener('click', () => go(-1));
        next.addEventListener('click', () => go(1));
        track.addEventListener('keydown', event => {
            if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); go(event.key === 'ArrowRight' ? 1 : -1); }
        });
        track.addEventListener('scroll', update, {passive: true});
        window.addEventListener('resize', update, {passive: true});
        update();
    });

    document.querySelectorAll('[data-gallery]').forEach(gallery => {
        const filters = gallery.querySelector('[data-filters]');
        if (!filters) return;
        filters.hidden = false;
        const buttons = Array.from(filters.querySelectorAll('button'));
        const cards = Array.from(gallery.querySelectorAll('[data-series]'));
        buttons.forEach(button => button.addEventListener('click', () => {
            const filter = button.dataset.filter;
            buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
            let visible = 0;
            cards.forEach(card => {
                card.hidden = filter !== 'all' && !card.dataset.series.split(' ').includes(filter);
                if (!card.hidden) visible++;
            });
            gallery.querySelector('[data-gallery-status]').textContent = `${visible} artworks shown`;
        }));
    });

    if (typeof HTMLDialogElement === 'undefined') return;
    const dialog = document.createElement('dialog');
    dialog.className = 'jenny-lightbox';
    dialog.setAttribute('aria-label', 'Artwork viewer');
    const inner = document.createElement('div');
    inner.className = 'jenny-lightbox-inner';
    function button(label, text, className) {
        const item = document.createElement('button');
        item.type = 'button'; item.className = className; item.setAttribute('aria-label', label); item.textContent = text;
        return item;
    }
    const close = button('Close artwork viewer', '×', 'jenny-lightbox-close');
    const previous = button('Previous artwork', '←', 'jenny-lightbox-prev');
    const next = button('Next artwork', '→', 'jenny-lightbox-next');
    const img = document.createElement('img'); img.className = 'jenny-lightbox-image';
    const caption = document.createElement('p'); caption.className = 'jenny-lightbox-caption'; caption.setAttribute('aria-live', 'polite');
    inner.append(close, previous, img, next, caption); dialog.append(inner); document.body.append(dialog);
    let opener; let links = []; let selected = 0;
    function show(index) {
        selected = (index + links.length) % links.length;
        const link = links[selected];
        img.src = link.href;
        img.alt = link.querySelector('img')?.alt || link.dataset.title || '';
        caption.textContent = link.dataset.title || '';
        previous.hidden = next.hidden = links.length < 2;
    }
    document.addEventListener('click', event => {
        const link = event.target.closest('a[data-lightbox]');
        if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault(); opener = link;
        const region = link.closest('[data-gallery], [data-collection-artworks]') || document;
        links = Array.from(region.querySelectorAll('a[data-lightbox]')).filter(item => !item.closest('[hidden]'));
        show(links.indexOf(link)); dialog.showModal(); document.documentElement.classList.add('jenny-lightbox-open'); close.focus();
    });
    close.addEventListener('click', () => dialog.close());
    previous.addEventListener('click', () => show(selected - 1));
    next.addEventListener('click', () => show(selected + 1));
    dialog.addEventListener('keydown', event => {
        if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); show(selected + (event.key === 'ArrowRight' ? 1 : -1)); }
    });
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => { document.documentElement.classList.remove('jenny-lightbox-open'); opener?.focus(); });
})();
