// Brilliant Dance Festival — shared site behavior (progressive enhancement)
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.addEventListener('DOMContentLoaded', function () {
    root.classList.add('js-ready');

    // ---- Mobile menu ----
    var toggle = document.querySelector('.nav-toggle');
    var nav = document.getElementById('site-nav');
    function setMenu(open) {
      if (!toggle || !nav) return;
      nav.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    }
    if (toggle && nav) {
      toggle.addEventListener('click', function () { setMenu(!nav.classList.contains('open')); });
    }

    // ---- Dropdown menus ----
    var menus = Array.prototype.slice.call(document.querySelectorAll('.has-menu'));
    function closeMenus(except) {
      menus.forEach(function (m) {
        if (m === except) return;
        m.classList.remove('open');
        m.querySelector('.menu-btn').setAttribute('aria-expanded', 'false');
      });
    }
    menus.forEach(function (m) {
      var btn = m.querySelector('.menu-btn');
      btn.addEventListener('click', function () {
        var open = !m.classList.contains('open');
        closeMenus(m);
        m.classList.toggle('open', open);
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      m.addEventListener('focusout', function (e) {
        if (!m.contains(e.relatedTarget) && window.innerWidth > 960) {
          m.classList.remove('open');
          btn.setAttribute('aria-expanded', 'false');
        }
      });
    });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.has-menu')) closeMenus();
      if (nav && toggle && nav.classList.contains('open') && !e.target.closest('.site-header')) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      var openMenu = document.querySelector('.has-menu.open');
      if (openMenu) { openMenu.querySelector('.menu-btn').focus(); closeMenus(); }
      if (nav && nav.classList.contains('open')) { setMenu(false); if (toggle) toggle.focus(); }
    });
    window.addEventListener('resize', function () { if (window.innerWidth > 960) setMenu(false); });

    // ---- Gentle reveal on scroll ----
    var items = document.querySelectorAll('.reveal');
    if (reduce || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-visible'); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
      items.forEach(function (el) { io.observe(el); });
    }

    // ---- Gold frame trace (decorative only; content never waits on it) ----
    var frames = document.querySelectorAll('.trace-frame');
    if (frames.length) {
      if (reduce || !('IntersectionObserver' in window)) {
        frames.forEach(function (el) { el.classList.add('is-traced'); });
      } else {
        root.classList.add('trace-ready');
        var tio = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) {
            if (en.isIntersecting) { en.target.classList.add('is-traced'); tio.unobserve(en.target); }
          });
        }, { threshold: 0.35 });
        frames.forEach(function (el) { tio.observe(el); });
      }
    }

    // ---- Contact form ----
    // No backend is connected. Submitting opens the visitor's email app with the
    // message pre-filled and addressed to the organizer; nothing is sent automatically.
    var form = document.getElementById('contact-form');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var v = function (id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; };
        var body = v('message') + '\n\n— ' + v('name') + '\n' + v('email') + (v('phone') ? '\n' + v('phone') : '');
        var subject = v('subject') || 'Brilliant Dance Festival inquiry';
        var status = document.getElementById('form-status');
        if (status) status.textContent = 'Your email app should open with your message ready to send.';
        window.location.href = 'mailto:' + form.getAttribute('data-mailto') +
          '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
      });
      var submit = form.querySelector('button[type=submit]');
      if (submit) submit.disabled = false;
      var fallback = document.getElementById('form-status');
      if (fallback) fallback.textContent = '';
    }

    // ---- Optional motion polish: sliding nav marker + localized button light ----
    // Native links, focus order and menus remain the source of truth. No handlers
    // prevent clicks, navigation or submissions; reduced-motion users keep the
    // existing static current-page underline and ordinary CSS states.
    if (nav && window.matchMedia && window.requestAnimationFrame) {
      var motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
      var desktop = window.matchMedia('(min-width: 961px)');
      var fine = window.matchMedia('(hover: hover) and (pointer: fine)');
      var mainItems = Array.prototype.slice.call(nav.querySelectorAll('.main-nav > ul > li > .nav-link, .main-nav > ul > li > .menu-btn'));
      if (mainItems.length) {
        var line = document.createElement('span');
        line.className = 'nav-motion-line';
        line.setAttribute('aria-hidden', 'true');
        nav.appendChild(line);
        var current = mainItems.filter(function (el) {
          return el.getAttribute('aria-current') === 'page' || el.parentElement.classList.contains('is-current');
        })[0] || null;
        var hovered = null;
        var queued = 0;
        function focusedItem() {
          var active = document.activeElement;
          return mainItems.filter(function (el) { return el.parentElement.contains(active); })[0] || null;
        }
        function placeIndicator() {
          queued = 0;
          var enabled = desktop.matches && motion.matches;
          nav.classList.toggle('nav-motion-ready', enabled);
          if (!enabled) { line.classList.remove('is-shown'); return; }
          var target = hovered || focusedItem() || current;
          if (!target) { line.classList.remove('is-shown'); return; }
          var box = target.getBoundingClientRect();
          var outer = nav.getBoundingClientRect();
          if (!box.width || !box.height) { line.classList.remove('is-shown'); return; }
          line.style.setProperty('--nav-motion-x', (box.left - outer.left) + 'px');
          line.style.setProperty('--nav-motion-y', (box.bottom - outer.top - 2) + 'px');
          line.style.setProperty('--nav-motion-w', box.width + 'px');
          line.classList.add('is-shown');
        }
        function queueIndicator() {
          if (!queued) queued = window.requestAnimationFrame(placeIndicator);
        }
        mainItems.forEach(function (el) {
          el.parentElement.addEventListener('pointerenter', function (e) {
            if (e.pointerType === 'touch' || !fine.matches) return;
            hovered = el;
            queueIndicator();
          });
          el.parentElement.addEventListener('pointerleave', function () {
            if (hovered === el) { hovered = null; queueIndicator(); }
          });
        });
        nav.addEventListener('pointerleave', function () { hovered = null; queueIndicator(); });
        nav.addEventListener('focusin', queueIndicator);
        nav.addEventListener('focusout', queueIndicator);
        window.addEventListener('resize', function () { hovered = null; queueIndicator(); });
        function watchPreference(query) {
          if (query.addEventListener) query.addEventListener('change', function () { hovered = null; queueIndicator(); });
          else if (query.addListener) query.addListener(function () { hovered = null; queueIndicator(); });
        }
        watchPreference(motion);
        watchPreference(desktop);
        watchPreference(fine);
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(queueIndicator);
        if ('ResizeObserver' in window) new ResizeObserver(queueIndicator).observe(nav);
        placeIndicator();
        // Start from the current real underline location instead of animating in
        // from the page corner on first paint.
        window.requestAnimationFrame(function () { line.classList.add('is-primed'); });
      }

      // Pointer light is only decorative, only on the active button and mouse.
      // It never transforms the button's hit area or modifies its destination.
      document.querySelectorAll('.btn').forEach(function (button) {
        button.addEventListener('pointermove', function (e) {
          if (!motion.matches || !fine.matches || e.pointerType !== 'mouse') return;
          var r = button.getBoundingClientRect();
          button.style.setProperty('--motion-x', (e.clientX - r.left) + 'px');
          button.style.setProperty('--motion-y', (e.clientY - r.top) + 'px');
          button.classList.add('motion-lit');
        }, { passive: true });
        function clearLight() { button.classList.remove('motion-lit'); }
        button.addEventListener('pointerleave', clearLight);
        button.addEventListener('pointercancel', clearLight);
      });
    }
  });
})();
