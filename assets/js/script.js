/* ==========================================================================
   YOGESHVEERAN — PORTFOLIO INTERACTIONS
   --------------------------------------------------------------------------
   Contents
   1.  Setup & feature detection
   2.  Theme switch (light / dark, saved in localStorage)
   3.  Preloader timeline + hero intro
   4.  Header state, hero parallax & active navigation
   5.  Scroll reveals, statement fill, about lines & expertise stack
   6.  Work section: reveals, image parallax & scroll-velocity effect
   7.  Services accordion
   8.  Cursor follower, "coming soon" toast
   9.  Smooth anchor scrolling (jQuery), mobile menu close & back to top
   10. Refresh hooks
   ========================================================================== */
(function ($) {
  'use strict';

  /* ==========================================================================
     1. SETUP & FEATURE DETECTION
     ========================================================================== */
  var root = document.documentElement;
  var reduceQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var hasGSAP = typeof window.gsap !== 'undefined';
  var hasScrollTrigger = hasGSAP && typeof window.ScrollTrigger !== 'undefined';

  if (hasScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    /* Mobile browsers resize the viewport when the address bar shows/hides.
       Ignoring those tiny resizes prevents pinned sections from jumping. */
    ScrollTrigger.config({ ignoreMobileResize: true });
  }

  function motionAllowed() {
    return !reduceQuery.matches;
  }

  /* Array-returning query helper (kept separate from the jQuery $ below) */
  function qsa(selector) {
    return Array.prototype.slice.call(document.querySelectorAll(selector));
  }

  function num(value, fallback) {
    var n = parseFloat(value);
    return isNaN(n) ? fallback : n;
  }

  function clamp(min, max, value) {
    return Math.min(max, Math.max(min, value));
  }


  /* ==========================================================================
     2. THEME SWITCH
     The inline script in <head> restores the saved theme before first paint;
     this block keeps the button, meta theme-color and storage in sync.
     ========================================================================== */
  var THEME_KEY = 'yv-theme';
  var themeToggle = document.getElementById('themeToggle');
  var metaThemeColor = document.getElementById('metaThemeColor');
  var themeSwitchTimer = null;

  function applyTheme(theme, persist) {
    var isDark = theme === 'dark';
    root.setAttribute('data-theme', isDark ? 'dark' : 'light');

    if (themeToggle) {
      themeToggle.setAttribute('aria-pressed', isDark ? 'true' : 'false');
      themeToggle.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
    }

    if (metaThemeColor) {
      metaThemeColor.setAttribute('content', isDark ? '#2E1A2E' : '#F2E4F3');
    }

    if (persist) {
      try {
        localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
      } catch (e) {}
    }
  }

  applyTheme(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light', false);

  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';

      /* Briefly enable colour transitions on every element in the page */
      root.classList.add('is-theme-switching');
      window.clearTimeout(themeSwitchTimer);
      themeSwitchTimer = window.setTimeout(function () {
        root.classList.remove('is-theme-switching');
      }, 760);

      applyTheme(next, true);
    });
  }


  /* ==========================================================================
     3. PRELOADER TIMELINE + HERO INTRO
     The preloader only displays while <html> has .is-loading, which the inline
     head script adds once per session when motion is allowed.
     ========================================================================== */
  var heroTl = null;
  var heroIntroPlayed = false;

  /* The intro timeline is built (paused) straight away so every hero element
     is already in its "from" state underneath the preloader. It then plays in
     step with the curtain wipe instead of popping in after it. */
  function buildHeroIntro() {
    if (!motionAllowed() || !hasGSAP) return null;

    var tl = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } });

    /* Five grouped tweens (instead of one per element group) keep startup
       light while preserving the staged reveal. */
    tl.from('.hero__meta-item', { y: 14, autoAlpha: 0, duration: 0.7, stagger: 0.08 }, 0)
      .from('.hero__name-inner', { yPercent: 112, duration: 1.05, ease: 'expo.out' }, 0.04)
      .from('.hero__ring, .hero__spark', { autoAlpha: 0, duration: 1.0, stagger: 0.16, ease: 'power2.out' }, 0.24)
      .from('.hero__portrait-wrap', { y: 46, autoAlpha: 0, scale: 0.95, duration: 1.05 }, 0.22)
      .from('.hero__role, .hero__lead, .stat-pill', { y: 22, autoAlpha: 0, duration: 0.8, stagger: 0.08 }, 0.46);

    return tl;
  }

  function playHeroIntro() {
    if (heroIntroPlayed || !heroTl) return;
    heroIntroPlayed = true;
    heroTl.play();
  }

  heroTl = buildHeroIntro();

  function initPreloader(onDone) {
    var preloader = document.getElementById('preloader');
    var isLoading = root.classList.contains('is-loading');

    if (!isLoading || !preloader) {
      onDone();
      return;
    }

    /* Reduced motion or missing GSAP: dismiss immediately */
    if (!motionAllowed() || !hasGSAP) {
      root.classList.remove('is-loading');
      onDone();
      return;
    }

    var finish = function () {
      root.classList.remove('is-loading');
      gsap.set(preloader, { clearProps: 'all' });
      onDone();
    };

    try {
      var counter = { value: 0 };
      var countEl = preloader.querySelector('.preloader__count');
      var barFill = preloader.querySelector('.preloader__bar-fill');

      var tl = gsap.timeline({
        defaults: { ease: 'power3.out' },
        onComplete: finish
      });

      /* The name and meta rows fade/rise in via CSS (see .preloader__inner),
         so they are already in their final position when GSAP measures the
         wipe. GSAP runs the counter and progress bar to 100 over ~0.72s. */
      tl.to(counter, {
          value: 100,
          duration: 0.62,
          ease: 'power2.inOut',
          onUpdate: function () {
            if (countEl) countEl.textContent = String(Math.round(counter.value)).padStart(2, '0');
          }
        }, 0.1)
        .to(barFill, { scaleX: 1, duration: 0.62, ease: 'power2.inOut' }, 0.1)
        /* Start the hero intro just as the curtain begins lifting, then wipe
           the full-screen overlay (and its contents) upward. */
        .add(playHeroIntro, 0.74)
        .to(preloader, { yPercent: -100, duration: 0.9, ease: 'power4.inOut' }, 0.74);
    } catch (err) {
      finish();
    }
  }

  /* If GSAP is unavailable the intro is skipped; CSS keeps everything visible. */
  initPreloader(playHeroIntro);


  /* ==========================================================================
     4. HEADER STATE, HERO PARALLAX & ACTIVE NAVIGATION
     ========================================================================== */
  var header = document.getElementById('siteHeader');

  function updateHeader() {
    if (!header) return;
    header.classList.toggle('is-scrolled', (window.pageYOffset || document.documentElement.scrollTop) > 16);
  }

  window.addEventListener('scroll', updateHeader, { passive: true });
  updateHeader();

  /* Gentle portrait parallax while the hero scrolls away */
  if (hasScrollTrigger && motionAllowed()) {
    gsap.to('.hero__portrait', {
      y: -34,
      ease: 'none',
      scrollTrigger: {
        trigger: '.hero',
        start: 'top top',
        end: 'bottom top',
        scrub: true,
        invalidateOnRefresh: true
      }
    });
  }

  /* Active section highlighting — watches a thin band around the viewport centre */
  var navAnchors = qsa('.primary-nav__link, .mobile-menu__list a, .footer-nav a');
  var watchedSections = ['about', 'expertise', 'projects', 'services', 'contact']
    .map(function (id) { return document.getElementById(id); })
    .filter(Boolean);

  function setActiveSection(id) {
    navAnchors.forEach(function (link) {
      var isActive = !!id && link.getAttribute('href') === '#' + id;
      link.classList.toggle('is-active', isActive);
      if (isActive) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  if (watchedSections.length && 'IntersectionObserver' in window) {
    var visibleSections = [];
    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var index = visibleSections.indexOf(entry.target.id);
        if (entry.isIntersecting && index === -1) {
          visibleSections.push(entry.target.id);
        } else if (!entry.isIntersecting && index !== -1) {
          visibleSections.splice(index, 1);
        }
      });
      setActiveSection(visibleSections.length ? visibleSections[visibleSections.length - 1] : '');
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });

    watchedSections.forEach(function (section) { sectionObserver.observe(section); });
  }


  /* ==========================================================================
     5. SCROLL REVEALS, STATEMENT FILL, ABOUT LINES & EXPERTISE STACK
     ========================================================================== */
  var mm = hasGSAP && hasScrollTrigger ? gsap.matchMedia() : null;

  if (mm && motionAllowed()) {
    /* ---- Generic fade-up reveals ---- */
    /* One batched ScrollTrigger covers every [data-reveal] element. Each tween
       is created only when its group scrolls into view, which keeps startup
       quick; elements are never pre-hidden, so content stays visible if this
       script does not run. */
    if (document.querySelector('[data-reveal]')) {
      ScrollTrigger.batch('[data-reveal]', {
        start: 'top 88%',
        once: true,
        onEnter: function (batch) {
          gsap.fromTo(batch, {
            y: 32,
            autoAlpha: 0
          }, {
            y: 0,
            autoAlpha: 1,
            duration: 0.9,
            ease: 'power3.out',
            stagger: 0.08,
            overwrite: true
          });
        }
      });
    }

    /* ---- About paragraph: lines rise one after another ---- */
    if (document.querySelector('.about__lead')) {
      gsap.from('.about__line-inner', {
        yPercent: 118,
        duration: 0.95,
        ease: 'power3.out',
        stagger: 0.09,
        scrollTrigger: {
          trigger: '.about__lead',
          start: 'top 80%',
          once: true
        }
      });
    }

    /* ---- Services rows: subtle stagger ---- */
    if (document.querySelector('.services__list')) {
      gsap.from('.service', {
        y: 24,
        autoAlpha: 0,
        duration: 0.8,
        ease: 'power3.out',
        stagger: 0.08,
        scrollTrigger: {
          trigger: '.services__list',
          start: 'top 84%',
          once: true
        }
      });
    }
  }

  /* ---- Statement: outlined text fills with plum as you scroll ---- */
  (function initStatementFill() {
    if (!hasScrollTrigger || !motionAllowed()) return;

    var statement = document.querySelector('[data-statement]');
    var fill = statement ? statement.querySelector('.statement__fill') : null;
    if (!statement || !fill) return;

    gsap.set(fill, { clipPath: 'inset(0 100% 0 0)' });
    gsap.to(fill, {
      clipPath: 'inset(0 0% 0 0)',
      ease: 'none',
      scrollTrigger: {
        trigger: statement,
        start: 'top 78%',
        end: 'bottom 58%',
        scrub: 0.5,
        invalidateOnRefresh: true
      }
    });
  })();

  /* ---- Expertise: cards underneath scale down gently as the stack builds ---- */
  if (mm) {
    mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', function () {
      var cards = qsa('.exp-card');
      if (cards.length < 2) return;

      var headerH = num(getComputedStyle(root).getPropertyValue('--header-h'), 78);
      var base = num(getComputedStyle(root).getPropertyValue('--stack-base'), 14);
      var step = num(getComputedStyle(root).getPropertyValue('--stack-step'), 24);
      var lastCard = cards[cards.length - 1];
      var lastTop = headerH + base + (cards.length - 1) * step;

      cards.forEach(function (card, index) {
        var depth = cards.length - 1 - index; /* how many cards will cover this one */
        if (depth <= 0) return;

        var nextCard = cards[index + 1];

        gsap.to(card, {
          scale: 1 - depth * 0.035,
          ease: 'none',
          scrollTrigger: {
            trigger: nextCard,
            start: 'top 96%',
            end: function () { return 'top ' + (lastTop + 8) + 'px'; },
            scrub: 0.35,
            invalidateOnRefresh: true
          }
        });
      });
    });
  }


  /* ==========================================================================
     6. WORK SECTION — REVEALS, PARALLAX & SCROLL-VELOCITY EFFECT
     ========================================================================== */
  (function initWork() {
    var work = document.getElementById('projects');
    if (!work || !hasScrollTrigger || !motionAllowed()) return;

    var projects = qsa('.project');

    /* Slide-in reveals: larger horizontal entrance on tablet/desktop,
       simple rise on phones. A single batched trigger watches all projects
       and builds each panel tween only as it scrolls into view. */
    if (mm && projects.length) {
      mm.add('(min-width: 768px)', function () {
        ScrollTrigger.batch(projects, {
          start: 'top 84%',
          once: true,
          onEnter: function (batch) {
            batch.forEach(function (project) {
              var panel = project.querySelector('.project__panel');
              if (!panel) return;
              var direction = project.classList.contains('project--flip') ? -1 : 1;

              gsap.from(panel, {
                x: 78 * direction,
                y: 42,
                autoAlpha: 0,
                duration: 1,
                ease: 'power3.out',
                overwrite: true
              });
            });
          }
        });
      });

      mm.add('(max-width: 767.98px)', function () {
        ScrollTrigger.batch(projects, {
          start: 'top 88%',
          once: true,
          onEnter: function (batch) {
            batch.forEach(function (project) {
              var panel = project.querySelector('.project__panel');
              if (!panel) return;

              gsap.from(panel, {
                y: 40,
                autoAlpha: 0,
                duration: 0.9,
                ease: 'power3.out',
                overwrite: true
              });
            });
          }
        });
      });
    }

    /* Slow image drift inside each preview frame */
    projects.forEach(function (project) {
      var img = project.querySelector('.project__img');
      if (!img) return;

      gsap.fromTo(img, { yPercent: -5 }, {
        yPercent: 5,
        ease: 'none',
        scrollTrigger: {
          trigger: project,
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
          invalidateOnRefresh: true
        }
      });
    });

    /* Fast scrolling briefly skews and softens the project list */
    var list = work.querySelector('.work__list');
    if (!list) return;

    var resetTimer = null;

    function resetVelocity() {
      list.classList.remove('is-velocity');
      list.style.setProperty('--work-skew', '0deg');
      list.style.setProperty('--work-blur', '0px');
    }

    ScrollTrigger.create({
      trigger: work,
      start: 'top bottom',
      end: 'bottom top',
      onUpdate: function (self) {
        var velocity = self.getVelocity();
        if (!velocity) return;

        var skew = clamp(-1.4, 1.4, velocity / -1200);
        var blur = clamp(0, 2.2, Math.abs(velocity) / 1100);

        /* Suspend the CSS ease while raw values stream in, then release it
           so the list springs back to level when scrolling settles. */
        list.classList.add('is-velocity');
        list.style.setProperty('--work-skew', skew.toFixed(3) + 'deg');
        list.style.setProperty('--work-blur', blur.toFixed(3) + 'px');

        window.clearTimeout(resetTimer);
        resetTimer = window.setTimeout(resetVelocity, 130);
      },
      onLeave: resetVelocity,
      onLeaveBack: resetVelocity
    });
  })();


  /* ==========================================================================
     7. SERVICES ACCORDION
     Without JavaScript every panel is open (CSS default). Once this runs,
     the list becomes a single-open accordion with animated grid rows.
     ========================================================================== */
  (function initAccordion() {
    var list = document.querySelector('[data-accordion]');
    if (!list) return;

    var items = Array.prototype.slice.call(list.querySelectorAll('.service'));
    if (!items.length) return;

    var triggers = items.map(function (item) {
      return item.querySelector('.service__trigger');
    });

    function setItem(item, open) {
      var button = item.querySelector('.service__trigger');
      var panel = item.querySelector('.service__panel');

      item.classList.toggle('is-open', open);
      if (button) button.setAttribute('aria-expanded', open ? 'true' : 'false');

      if (panel) {
        panel.setAttribute('aria-hidden', open ? 'false' : 'true');
        if (open) {
          panel.removeAttribute('inert');
        } else {
          panel.setAttribute('inert', '');
        }
      }
    }

    var refreshTimer = null;

    function scheduleRefresh() {
      if (!hasScrollTrigger) return;
      window.clearTimeout(refreshTimer);
      /* Panel transition lasts 0.8s; recalculate trigger positions after it */
      refreshTimer = window.setTimeout(function () {
        ScrollTrigger.refresh();
      }, 860);
    }

    /* First item open, the rest closed */
    items.forEach(function (item, index) {
      setItem(item, index === 0);
    });

    triggers.forEach(function (button, index) {
      if (!button) return;

      button.addEventListener('click', function () {
        var item = items[index];
        var willOpen = !item.classList.contains('is-open');

        items.forEach(function (other, otherIndex) {
          setItem(other, otherIndex === index ? willOpen : false);
        });

        scheduleRefresh();
      });

      /* Arrow keys / Home / End move between service headings */
      button.addEventListener('keydown', function (event) {
        var key = event.key;
        var targetIndex = null;

        if (key === 'ArrowDown') targetIndex = (index + 1) % triggers.length;
        else if (key === 'ArrowUp') targetIndex = (index - 1 + triggers.length) % triggers.length;
        else if (key === 'Home') targetIndex = 0;
        else if (key === 'End') targetIndex = triggers.length - 1;

        if (targetIndex !== null && triggers[targetIndex]) {
          event.preventDefault();
          triggers[targetIndex].focus();
        }
      });
    });

    /* Enable collapse styling, then switch transitions on a frame later so
       the initial state snaps into place without animating. */
    list.classList.add('is-ready');
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () {
        list.classList.add('is-animated');
      });
    });
  })();


  /* ==========================================================================
     8. CURSOR FOLLOWER & "COMING SOON" TOAST
     ========================================================================== */
  (function initCursorFollower() {
    var follower = document.getElementById('cursorFollower');
    if (!follower || !hasGSAP || !motionAllowed()) return;

    var finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!finePointer) return;

    var label = follower.querySelector('.cursor-follower__label');
    var projects = qsa('.project');
    var ready = false;
    var moveX, moveY;

    /* CSS keeps the follower hidden until a project card is hovered, so the
       GSAP setup is deferred to that first hover — nothing to pay for at load. */
    function setupFollower() {
      if (ready) return;
      ready = true;

      gsap.set(follower, { xPercent: -50, yPercent: -50, scale: 0.55, autoAlpha: 0 });
      moveX = gsap.quickTo(follower, 'x', { duration: 0.5, ease: 'power3' });
      moveY = gsap.quickTo(follower, 'y', { duration: 0.5, ease: 'power3' });

      window.addEventListener('mousemove', function (event) {
        moveX(event.clientX);
        moveY(event.clientY);
      }, { passive: true });

      document.addEventListener('mouseleave', function () {
        gsap.to(follower, { autoAlpha: 0, duration: 0.3, overwrite: 'auto' });
      });
    }

    projects.forEach(function (project) {
      project.addEventListener('mouseenter', function (event) {
        setupFollower();
        if (label) label.textContent = project.getAttribute('data-cursor') || 'View';
        /* Jump to the pointer before showing so it never flies in from the corner */
        gsap.set(follower, { x: event.clientX, y: event.clientY });
        gsap.to(follower, { autoAlpha: 1, scale: 1, duration: 0.45, ease: 'power3.out', overwrite: 'auto' });
      });

      project.addEventListener('mouseleave', function () {
        if (!ready) return;
        gsap.to(follower, { autoAlpha: 0, scale: 0.55, duration: 0.35, ease: 'power3.out', overwrite: 'auto' });
      });
    });
  })();

  (function initToast() {
    var toast = document.getElementById('toast');
    var toastTimer = null;

    qsa('[data-soon]').forEach(function (button) {
      button.addEventListener('click', function () {
        if (!toast) return;
        var name = button.getAttribute('data-soon') || 'This link';

        toast.textContent = name + ' is coming soon — the link isn\u2019t public yet.';
        toast.classList.add('is-visible');

        window.clearTimeout(toastTimer);
        toastTimer = window.setTimeout(function () {
          toast.classList.remove('is-visible');
        }, 3600);
      });
    });
  })();


  /* ==========================================================================
     9. SMOOTH ANCHOR SCROLLING (jQuery), MOBILE MENU CLOSE & BACK TO TOP
     Every in-page link scrolls to the target minus 90px. Links inside the
     Bootstrap offcanvas wait for the menu to finish closing first.
     ========================================================================== */
  var SCROLL_OFFSET = 90;
  var SCROLL_DURATION = 900;

  function focusTarget(target) {
    if (!target || !target.matches) return;

    /* Only landmark sections receive focus so keyboard users continue from
       the section they jumped to. tabindex="-1" keeps them out of tab order. */
    if (target.matches('main, section, footer')) {
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      try {
        target.focus({ preventScroll: true });
      } catch (e) {
        target.focus();
      }
    }
  }

  $(document).on('click', 'a[href^="#"]', function (event) {
    var href = this.getAttribute('href');
    if (!href || href === '#' || href === '#!') return;

    var target;
    try {
      target = document.querySelector(href);
    } catch (e) {
      return;
    }
    if (!target) return;

    event.preventDefault();

    var link = this;
    var reduce = reduceQuery.matches;
    var offcanvasEl = link.closest ? link.closest('.offcanvas') : null;

    function scrollToTarget() {
      var targetTop = Math.max(0, Math.round($(target).offset().top - SCROLL_OFFSET));

      if (reduce) {
        window.scrollTo(0, targetTop);
      } else {
        $('html, body').stop(true).animate({ scrollTop: targetTop }, SCROLL_DURATION, 'swing');
      }

      /* Keep the address bar shareable without triggering the browser's jump */
      try {
        window.history.pushState(null, '', href);
      } catch (e) {
        /* file:// or sandboxed contexts may refuse history updates */
      }

      focusTarget(target);
    }

    if (offcanvasEl && window.bootstrap && window.bootstrap.Offcanvas) {
      var instance = window.bootstrap.Offcanvas.getInstance(offcanvasEl);

      if (instance) {
        var started = false;
        var startScroll = function () {
          if (started) return;
          started = true;
          scrollToTarget();
        };

        offcanvasEl.addEventListener('hidden.bs.offcanvas', startScroll, { once: true });
        /* Fallback in case the hidden event is delayed or missed */
        window.setTimeout(startScroll, 460);
        instance.hide();
        return;
      }
    }

    scrollToTarget();
  });


  /* ==========================================================================
     10. REFRESH HOOKS
     Recalculate ScrollTrigger positions once fonts and lazy images settle.
     ========================================================================== */
  if (hasScrollTrigger) {
    /* Fonts and window load usually settle within the same frame; coalesce
       them into a single refresh instead of recalculating every trigger twice. */
    var refreshQueued = false;

    function queueRefresh() {
      if (refreshQueued) return;
      refreshQueued = true;
      window.requestAnimationFrame(function () {
        refreshQueued = false;
        ScrollTrigger.refresh();
      });
    }

    window.addEventListener('load', queueRefresh);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(queueRefresh).catch(function () {});
    }
  }

})(jQuery);
