(function () {
  'use strict';

  const DEFAULT_CONFIG_URL = 'https://sandshru.github.io/countdown/config.json';
  const POLL_MS = 60_000;

  const DEFAULTS = {
    eventName:        'Countdown',
    stationName:      'DEPARTURES',
    originalDeadline: '2027-01-01T00:00:00',
    deadline:         '2027-01-01T00:00:00',
    timezone:         'Europe/London',
    description:      'The countdown is live.',
    borderColour1:    '#111111',
    borderColour2:    '#1e2a3a',
  };

  const DOW = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  function p2(n) { return String(n).padStart(2, '0'); }

  const STYLES = `
    @import url('https://fonts.googleapis.com/css2?family=VT323&display=swap');

    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

    :host { display: block; font-family: 'VT323', 'Courier New', monospace; }

    .border-outer { padding: 14px; background: #111111; }
    .border-inner  { padding: 8px;  background: #1e2a3a; }

    .board { width: 100%; background: #050505; color: #f5a623; border-bottom: 2px solid #1c1c1c; overflow: hidden; }

    .header { display: flex; justify-content: space-between; align-items: flex-start; padding: 12px 28px; background: #070707; border-bottom: 1px solid #1c1c1c; }
    .header-left { display: flex; align-items: flex-start; gap: 14px; }
    .led { width: 10px; height: 10px; border-radius: 50%; background: #f5a623; box-shadow: 0 0 8px #f5a623, 0 0 16px rgba(245,166,35,0.4); margin-top: 7px; flex-shrink: 0; }
    .station-name { font-size: clamp(24px, 3.8vw, 40px); line-height: 1.1; letter-spacing: 4px; text-shadow: 0 0 10px rgba(245,166,35,0.45); }
    .event-subheading { font-size: clamp(15px, 2vw, 24px); color: #b07010; letter-spacing: 1px; margin-top: 2px; }
    .header-right { text-align: right; padding-top: 2px; }
    .current-date { font-size: clamp(15px, 2vw, 22px); color: #b07010; letter-spacing: 1px; }
    .current-time { font-size: clamp(24px, 3.2vw, 36px); letter-spacing: 3px; text-shadow: 0 0 8px rgba(245,166,35,0.45); }

    .countdown-area { display: flex; border-bottom: 1px solid #1c1c1c; }
    .countdown-unit { flex: 1; text-align: center; padding: 18px 12px 14px; }
    .countdown-unit + .countdown-unit { border-left: 1px solid #1c1c1c; }
    .unit-label { font-size: clamp(14px, 2vw, 20px); color: #6a3e08; letter-spacing: 5px; margin-bottom: 4px; }
    .unit-value { font-size: clamp(60px, 12vw, 130px); line-height: 0.9; text-shadow: 0 0 8px rgba(245,166,35,0.45), 0 0 24px rgba(245,166,35,0.12); }

    .info-row { display: flex; justify-content: space-between; align-items: center; padding: 8px 28px; background: #070707; border-top: 1px solid #1c1c1c; border-bottom: 1px solid #1c1c1c; }
    .until-text { font-size: clamp(15px, 2vw, 22px); color: #b07010; letter-spacing: 1px; }
    .status-badge { display: flex; align-items: center; gap: 8px; font-size: clamp(17px, 2.2vw, 26px); letter-spacing: 2px; }
    .status-badge.on-time { color: #00cc44; }
    .status-badge.delayed { color: #ff4040; }
    .status-dot { width: 8px; height: 8px; border-radius: 50%; background: currentColor; box-shadow: 0 0 6px currentColor; flex-shrink: 0; }

    .marquee-wrap { overflow: hidden; background: #030303; padding: 7px 0; }
    .marquee-track { display: inline-block; white-space: nowrap; padding-left: 100%; font-size: clamp(15px, 2vw, 21px); color: #b07010; letter-spacing: 1px; animation: scroll-left 50s linear infinite; }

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
      this._cfg = { ...DEFAULTS };
      this._intervals = [];
    }

    connectedCallback() {
      const configUrl = this.getAttribute('config-url') || DEFAULT_CONFIG_URL;
      this._root.innerHTML = `<style>${STYLES}</style>${TEMPLATE}`;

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
      this._el('borderOuter').style.background = c.borderColour1 || '#111111';
      this._el('borderInner').style.background = c.borderColour2 || '#1e2a3a';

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
