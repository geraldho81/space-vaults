/* Space Vaults Workbench & Interactions */
(function () {
  'use strict';

  /* 1. Mobile Navigation Drawer */
  const navToggle = document.getElementById('navToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');
  if (navToggle && mobileDrawer) {
    navToggle.addEventListener('click', () => {
      const open = !mobileDrawer.hidden;
      mobileDrawer.hidden = open;
      navToggle.setAttribute('aria-expanded', String(!open));
    });
    mobileDrawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        mobileDrawer.hidden = true;
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* 2. Video Loop Control (Pause on hover, focus, or toggle) */
  document.querySelectorAll('[data-loop]').forEach((el) => {
    const btn = el.querySelector('[data-loop-toggle]');
    if (!btn) return;
    const state = {
      seen: false,
      hover: false,
      focus: false,
      held: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    };
    const sync = () => {
      const run = state.seen && !state.hover && !state.focus && !state.held;
      el.classList.toggle('is-running', run);
      el.querySelectorAll('video').forEach((v) => {
        if (run) v.play().catch(() => {});
        else v.pause();
      });
      btn.textContent = state.held ? 'Play' : 'Pause';
    };
    btn.addEventListener('click', () => {
      state.held = !state.held;
      sync();
    });
    [
      ['pointerenter', 'hover', true],
      ['pointerleave', 'hover', false],
      ['focusin', 'focus', true],
      ['focusout', 'focus', false],
    ].forEach(([evt, key, val]) => {
      el.addEventListener(evt, () => {
        state[key] = val;
        sync();
      });
    });
    new IntersectionObserver(([entry]) => {
      state.seen = entry.isIntersecting;
      sync();
    }).observe(el);
  });

  /* 3. Workbench Tab Switcher (Keyboard + Click) */
  const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
  const panels = Array.from(document.querySelectorAll('[role="tabpanel"]'));

  function activateTab(tabId) {
    tabs.forEach((t) => {
      const active = t.id === tabId;
      t.setAttribute('aria-selected', String(active));
      t.tabIndex = active ? 0 : -1;
    });
    panels.forEach((p) => {
      p.hidden = p.getAttribute('aria-labelledby') !== tabId;
    });
  }

  tabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => activateTab(tab.id));
    tab.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const next = e.key === 'ArrowRight'
          ? tabs[(idx + 1) % tabs.length]
          : tabs[(idx - 1 + tabs.length) % tabs.length];
        activateTab(next.id);
        next.focus();
      }
    });
  });

  const heroCloudBtn = document.getElementById('heroCloudBtn');
  const heroColoBtn = document.getElementById('heroColoBtn');
  if (heroCloudBtn) heroCloudBtn.addEventListener('click', () => activateTab('tab-cloud'));
  if (heroColoBtn) heroColoBtn.addEventListener('click', () => activateTab('tab-colo'));

  /* 4. Cloud Workbench State */
  const cloudSpecs = {
    basic: { slug: 'b-1vcpu-1gb', spec: '1 vCPU, 1 GB RAM, 25 GB NVMe', transfer: '1 TB monthly', price: '$0.006/hr ($4.00/mo)' },
    dedicated: { slug: 'd-2vcpu-4gb', spec: '2 vCPU, 4 GB RAM, 80 GB NVMe', transfer: '4 TB monthly', price: '$0.054/hr ($36.00/mo)' },
    memory: { slug: 'm-2vcpu-16gb', spec: '2 vCPU, 16 GB RAM, 100 GB NVMe', transfer: '4 TB monthly', price: '$0.095/hr ($64.00/mo)' },
    gpu: { slug: 'g-1x-l40s', spec: '1x L40S, 64 GB RAM, 500 GB NVMe', transfer: '10 TB monthly', price: '$0.729/hr ($490.00/mo)' },
  };

  function updateCloudWorkbench() {
    const tierEl = document.querySelector('input[name="cloud-tier"]:checked');
    const metroEl = document.querySelector('input[name="cloud-metro"]:checked');
    if (!tierEl || !metroEl) return;
    const info = cloudSpecs[tierEl.value];
    document.getElementById('wbCloudSpec').textContent = info.spec;
    document.getElementById('wbCloudTransfer').textContent = info.transfer;
    document.getElementById('wbCloudPrice').textContent = info.price;
    document.getElementById('wbCliCmd').textContent = `svctl vault create --region ${metroEl.value} --plan ${info.slug}`;
  }

  document.querySelectorAll('input[name="cloud-tier"], input[name="cloud-metro"]').forEach((input) => {
    input.addEventListener('change', updateCloudWorkbench);
  });

  const wbCopyBtn = document.getElementById('wbCopyBtn');
  if (wbCopyBtn) {
    wbCopyBtn.addEventListener('click', () => {
      const text = document.getElementById('wbCliCmd').textContent;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).catch(() => {});
      }
      wbCopyBtn.textContent = 'Copied';
      setTimeout(() => { wbCopyBtn.textContent = 'Copy'; }, 1200);
    });
  }

  /* 5. Colocation Workbench State */
  const coloFootprints = {
    '1u': { label: '1U shared rack slot', base: 89 },
    '10u': { label: '10U quarter rack', base: 340 },
    '21u': { label: '21U half cabinet', base: 620 },
    '42u': { label: '42U locking cabinet', base: 1090 },
  };
  const coloNetworks = { '1g': 75, '10g': 220, '100g': 950 };

  function updateColoWorkbench() {
    const sizeEl = document.querySelector('input[name="colo-size"]:checked');
    const powerEl = document.querySelector('input[name="colo-power"]:checked');
    const netEl = document.querySelector('input[name="colo-net"]:checked');
    if (!sizeEl || !powerEl || !netEl) return;
    const fp = coloFootprints[sizeEl.value];
    const mult = powerEl.value === '2n' ? 1.15 : 1;
    const total = Math.round(fp.base * mult + coloNetworks[netEl.value]);
    document.getElementById('wbColoEnclosure').textContent = fp.label;
    document.getElementById('wbColoPower').textContent = powerEl.value === '2n' ? '2N A+B dual feeds' : 'N+1 single feed';
    document.getElementById('wbColoPrice').textContent = `$${total.toLocaleString()}.00/mo`;
  }

  document.querySelectorAll('input[name="colo-size"], input[name="colo-power"], input[name="colo-net"]').forEach((input) => {
    input.addEventListener('change', updateColoWorkbench);
  });

  /* 6. Pricing Table Period Switch */
  document.querySelectorAll('input[name="billing-period"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      const mode = radio.value;
      document.querySelectorAll('#pricingBody td[data-monthly]').forEach((cell) => {
        cell.textContent = mode === 'hourly' ? cell.dataset.hourly : cell.dataset.monthly;
      });
    });
  });

  /* 7. Honest Form Handler (data-endpoint="") */
  document.querySelectorAll('form[data-endpoint]').forEach((form) => {
    const input = form.querySelector('input');
    const help = form.querySelector('[aria-live]');
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const ok = input.checkValidity();
      input.toggleAttribute('aria-invalid', !ok);
      if (!ok) {
        input.setAttribute('aria-describedby', help.id);
        help.textContent = 'That address looks incomplete. Write it as name@example.com.';
        input.focus();
        return;
      }
      if (!form.dataset.endpoint) {
        help.textContent = 'Nothing was sent: this form is not connected yet.';
        return;
      }
      fetch(form.dataset.endpoint, { method: 'POST', body: new FormData(form) })
        .then((r) => {
          help.textContent = r.ok ? `Request recorded for ${input.value.trim()}.` : 'Submission failed. Try again.';
        })
        .catch(() => {
          help.textContent = 'Submission failed. Try again.';
        });
    });
  });

  /* 8. One Reveal Surviving No-Script */
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        }
      });
    },
    { rootMargin: '0px 0px -10% 0px' }
  );
  document.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el));

  updateCloudWorkbench();
  updateColoWorkbench();
})();
