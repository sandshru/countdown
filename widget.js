(function () {
  'use strict';

  const DEFAULT_CONFIG_URL = 'https://sandshru.github.io/countdown/config.json';
  const BASE_URL           = 'https://sandshru.github.io/countdown/';
  const POLL_MS            = 60_000;
  const ALLOWED_THEMES     = ['amber', 'white', 'green'];

  const DEFAULTS = {
    eventName:        'Countdown',
    stationName:      'DEPARTURES',
    originalDeadline: '2027-01-01T00:00:00',
    deadline:         '2027-01-01T00:00:00',
    timezone:         'Europe/London',
    description:      'The countdown is live.',
    theme:            'amber',
    textColour:       null,
    borderColour1:    null,
    borderColour2:    null,
  };

  const DOW = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  function p2(n) { return String(n).padStart(2, '0'); }

  // Structural CSS only — colours come entirely from the loaded theme file.
  // Amber values are defined here as fallbacks in case the theme file fails to load.
  const STYLES = `
    @import url('https://fonts.googleapis.com/css2?family=VT323&display=swap');

    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

    :host {
      display: block;
      font-family: 'VT323', 'Courier New', monospace;
      /* Amber fallbacks — overridden by theme <link> that follows in the shadow root */
      --colour-text:       #f5a623;
      --colour-text-dim:   #b07010;
      --colour-text-dark:  #6a3e08;
      --colour-glow:       rgba(245, 166, 35, 0.45);
      --colour-glow-soft:  rgba(245, 166, 35, 0.12);
      --colour-ok:         #00cc44;
      --colour-delayed:    #ff4040;
      --colour-bg:         #050505;
      --colour-bg-alt:     #070707;
      --colour-bg-marquee: #030303;
      --colour-divider:    #1c1c1c;
      --colour-border-1:   #111111;
      --colour-border-2:   #1e2a3a;
    }

    .border-outer { padding: 14px; background: var(--colour-border-1); }
    .border-inner  { padding: 8px;  background: var(--colour-border-2); }

    .board { width: 100%; background: var(--colour-bg); color: var(--colour-text); border-bottom: 2px solid var(--colour-divider); overflow: hidden; }

    .header { display: flex; justify-content: space-between; align-items: flex-start; padding: 12px 28px; background: var(--colour-bg-alt); border-bottom: 1px solid var(--colour-divider); }
    .header-left { display: flex; align-items: flex-start; gap: 14px; }
    .led { width: 10px; height: 10px; border-radius: 50%; background: var(--colour-text); box-shadow: 0 0 8px var(--colour-text), 0 0 16px var(--colour-glow); margin-top: 7px; flex-shrink: 0; }
    .station-name { font-size: clamp(24px, 3.8vw, 40px); line-height: 1.1; letter-spacing: 4px; text-shadow: 0 0 10px var(--colour-glow); }
    .event-subheading { font-size: clamp(15px, 2vw, 24px); color: var(--colour-text-dim); letter-spacing: 1px; margin-top: 2px; }
    .header-right { text-align: right; padding-top: 2px; }
    .current-date { font-size: clamp(15px, 2vw, 22px); color: var(--colour-text-dim); letter-spacing: 1px; }
    .current-time { font-size: clamp(24px, 3.2vw, 36px); letter-spacing: 3px; text-shadow: 0 0 8px var(--colour-glow); }

    .countdown-area { display: flex; border-bottom: 1px solid var(--colour-divider); }
    .countdown-unit { flex: 1; text-align: center; padding: 18px 12px 14px; }
    .countdown-unit + .countdown-unit { border-left: 1px solid var(--colour-divider); }
    .unit-label { font-size: clamp(14px, 2vw, 20px); color: var(--colour-text-dark); letter-spacing: 5px; margin-bottom: 4px; }
    .unit-value { font-size: clamp(60px, 12vw, 130px); line-height: 0.9; text-shadow: 0 0 8px var(--colour-glow), 0 0 24px var(--colour-glow-soft); }

    .info-row { display: flex; justify-content: space-between; align-items: center; padding: 8px 28px; background: var(--colour-bg-alt); border-top: 1px solid var(--colour-divider); border-bottom: 1px solid var(--colour-divider); }
    .until-text { font-size: clamp(15px, 2vw, 22px); color: var(--colour-text-dim); letter-spacing: 1px; }
    .status-badge { display: flex; align-items: center; gap: 8px; font-size: clamp(17px, 2.2vw, 26px); letter-spacing: 2px; }
    .status-badge.on-time { color: var(--colour-ok); }
    .status-badge.delayed { color: var(--colour-delayed); }
    .status-dot { width: 8px; height: 8px; border-radius: 50%; background: currentColor; box-shadow: 0 0 6px currentColor; flex-shrink: 0; }

    .marquee-wrap { overflow: hidden; background: var(--colour-bg-marquee); padding: 7px 0; }
    .marquee-track { display: inline-block; white-space: nowrap; padding-left: 100%; font-size: clamp(15px, 2vw, 21px); color: var(--colour-text-dim); letter-spacing: 1px; animation: scroll-left 50s linear infinite; }
    @keyframes scroll-left { from { transform: translateX(0); } to { transform: translateX(-100%); } }
    .marquee-wrap.flickering { animation: flicker 0.12s steps(2, end) 5; }
    @keyframes flicker { 0%, 100% { opacity: 1; } 50% { opacity: 0.1; } }

    @media (max-width: 540px) {
      .header { flex-direction: column; gap: 8px; padding: 10px 16px; }
      .header-right { text-align: left; }
      .info-row { flex-direction: column; align-items: flex-start; gap: 4px; padding: 8px 16px; }
      .countdown-unit { padding: 12px 6px; }
      .unit-value { font-size: clamp(44px, 16vw, 100px); }
    }
  `;

  const TEMPLATE = `
    <div class="border-outer" id="borderOuter">
    <div class="border-inner" id="borderInner">
    <div class="board">
      <div class="header">
        <div class="header-left">
          <div class="led"></div>
          <div>
            <div class="station-name" id="stationName">DEPARTURES</div>
            <div class="event-subheading" id="eventSubheading">Countdown</div>
          </div>
        </div>
        <div class="header-right">
          <div class="current-date" id="currentDate">&nbsp;</div>
          <div class="current-time" id="currentTime">&nbsp;</div>
        </div>
      </div>
      <div class="countdown-area">
        <div class="countdown-unit"><div class="unit-label">DAYS</div><div class="unit-value" id="days">---</div></div>
        <div class="countdown-unit"><div class="unit-label">HRS</div><div class="unit-value" id="hours">--</div></div>
        <div class="countdown-unit"><div class="unit-label">MIN</div><div class="unit-value" id="minutes">--</div></div>
        <div class="countdown-unit"><div class="unit-label">SEC</div><div class="unit-value" id="seconds">--</div></div>
      </div>
      <div class="info-row">
        <div class="until-text" id="untilText">Until: —</div>
        <div class="status-badge on-time" id="statusBadge">
          <div class="status-dot"></div>
          <span id="statusText">ON TIME</span>
        </div>
      </div>
      <div class="marquee-wrap" id="marqueeWrap">
        <div class="marquee-track" id="marqueeTrack"></div>
      </div>
    </div>
    </div>
    </div>
  `;

  class CountdownBoard extends HTMLElement {
    constructor() {
      super();
      this._root = this.attachShadow({ mode: 'open' });
      this._cfg  = { ...DEFAULTS };
      this._intervals = [];
      this._activeTheme = null;
    }

    connectedCallback() {
      const configUrl = this.getAttribute('config-url') || DEFAULT_CONFIG_URL;

      // Determine initial theme from attribute or default; config.json may update it
      const initTheme = this._resolveTheme(this.getAttribute('theme') || 'amber');

      // Inject styles then theme link (link comes after style so it overrides fallbacks)
      this._root.innerHTML =
        `<style>${STYLES}</style>` +
        `<link id="themeLink" rel="stylesheet" href="${BASE_URL}themes/${initTheme}.css">` +
        TEMPLATE;

      this._activeTheme = initTheme;

      this._applyConfig();
      this._fetchConfig(configUrl);
      this._intervals.push(setInterval(() => this._fetchConfig(configUrl), POLL_MS));
      this._tick();
      this._intervals.push(setInterval(() => this._tick(), 1_000));
      this._intervals.push(setInterval(() => this._triggerFlicker(), 20_000));
    }

    disconnectedCallback() {
      this._intervals.forEach(clearInterval);
      this._intervals = [];
    }

    _el(id) { return this._root.getElementById(id); }

    _resolveTheme(name) {
      return ALLOWED_THEMES.includes(name) ? name : 'amber';
    }

    async _fetchConfig(url) {
      try {
        const res = await fetch(url + '?t=' + Date.now());
        if (!res.ok) return;
        const data = await res.json();
        this._cfg = { ...DEFAULTS, ...data };
        this._applyConfig();
      } catch { /* keep last-known config */ }
    }

    _applyConfig() {
      const c = this._cfg;

      // Theme: element attribute > config.json > default
      const theme = this._resolveTheme(this.getAttribute('theme') || c.theme || 'amber');
      if (theme !== this._activeTheme) {
        this._el('themeLink').href = BASE_URL + 'themes/' + theme + '.css';
        this._activeTheme = theme;
      }

      // Individual colour overrides applied as inline custom properties on the host element.
      // Inline styles on :host have higher specificity than :host rules in the theme file.
      const overrides = [
        ['--colour-text',     c.textColour],
        ['--colour-border-1', c.borderColour1],
        ['--colour-border-2', c.borderColour2],
      ];
      for (const [prop, val] of overrides) {
        if (val) this.style.setProperty(prop, val);
        else     this.style.removeProperty(prop);
      }

      this._el('stationName').textContent     = c.stationName;
      this._el('eventSubheading').textContent = c.eventName;

      const deadline = new Date(c.deadline);
      const dateStr  = deadline.toISOString().slice(0, 16).replace('T', ' ') + ' GMT';
      this._el('untilText').textContent = 'Until: ' + dateStr;

      const slipMs = deadline - new Date(c.originalDeadline);
      const badge  = this._el('statusBadge');
      const status = this._el('statusText');

      if (slipMs > 0) {
        const d = Math.floor(slipMs / 86_400_000);
        const h = Math.floor((slipMs % 86_400_000) / 3_600_000);
        let label = 'DELAYED';
        if (d > 0) label += ' +' + d + 'd';
        if (h > 0) label += ' ' + h + 'h';
        badge.className    = 'status-badge delayed';
        status.textContent = label;
      } else {
        badge.className    = 'status-badge on-time';
        status.textContent = 'ON TIME';
      }

      const gap = '\u00a0'.repeat(12);
      this._el('marqueeTrack').textContent = `>>> ${c.description}${gap}${c.eventName} Countdown${gap}`;
    }

    _tick() {
      const now = new Date();
      this._el('currentDate').textContent =
        `${DOW[now.getDay()]} ${p2(now.getDate())} ${MON[now.getMonth()]} ${now.getFullYear()}`;
      this._el('currentTime').textContent =
        `${p2(now.getHours())}:${p2(now.getMinutes())}:${p2(now.getSeconds())}`;

      let diff = Math.max(0, new Date(this._cfg.deadline) - now);
      const days = Math.floor(diff / 86_400_000); diff %= 86_400_000;
      const hrs  = Math.floor(diff /  3_600_000); diff %=  3_600_000;
      const mins = Math.floor(diff /     60_000); diff %=     60_000;
      const secs = Math.floor(diff /      1_000);

      this._el('days').textContent    = days;
      this._el('hours').textContent   = p2(hrs);
      this._el('minutes').textContent = p2(mins);
      this._el('seconds').textContent = p2(secs);
    }

    _triggerFlicker() {
      const wrap = this._el('marqueeWrap');
      wrap.classList.remove('flickering');
      void wrap.offsetWidth;
      wrap.classList.add('flickering');
      wrap.addEventListener('animationend', () => wrap.classList.remove('flickering'), { once: true });
    }
  }

  customElements.define('countdown-board', CountdownBoard);
})();
