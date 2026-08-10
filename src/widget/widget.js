// Triangle Accessibility Suite — Standalone Embeddable Widget
// Usage: <script src="https://triangleaccessibility.com/suite/widget.js" async></script>

(function() {
  'use strict';

  if (window.__TRIANGLE_WIDGET__) return;
  window.__TRIANGLE_WIDGET__ = true;

  const CONFIG = {
    apiUrl: 'https://triangleaccessibility.com/api/v1',
    position: 'bottom-right',
    primaryColor: '#00D4AA',
    autoScan: true
  };

  // Load configuration from data attributes
  const scriptTag = document.currentScript;
  if (scriptTag) {
    CONFIG.position = scriptTag.dataset.position || CONFIG.position;
    CONFIG.primaryColor = scriptTag.dataset.color || CONFIG.primaryColor;
    CONFIG.autoScan = scriptTag.dataset.autoScan !== 'false';
  }

  // Inject styles
  const styles = document.createElement('style');
  styles.textContent = `
    .triangle-widget-container {
      position: fixed;
      ${CONFIG.position.includes('bottom') ? 'bottom: 24px;' : 'top: 24px;'}
      ${CONFIG.position.includes('right') ? 'right: 24px;' : 'left: 24px;'}
      z-index: 999999;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }
    .triangle-widget-toggle {
      width: 56px;
      height: 56px;
      border-radius: 50%;
      background: ${CONFIG.primaryColor};
      color: #0A0A0F;
      border: none;
      cursor: pointer;
      box-shadow: 0 4px 20px rgba(0,0,0,0.3), 0 0 0 4px rgba(0,212,170,0.1);
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      position: relative;
    }
    .triangle-widget-toggle:hover {
      transform: scale(1.1) rotate(10deg);
      box-shadow: 0 6px 30px rgba(0,212,170,0.4), 0 0 0 6px rgba(0,212,170,0.15);
    }
    .triangle-widget-toggle svg {
      width: 28px;
      height: 28px;
    }
    .triangle-widget-badge {
      position: absolute;
      top: -4px;
      right: -4px;
      width: 20px;
      height: 20px;
      background: #FF4444;
      color: #fff;
      border-radius: 50%;
      font-size: 11px;
      font-weight: bold;
      display: flex;
      align-items: center;
      justify-content: center;
      animation: triangle-pulse 2s infinite;
    }
    @keyframes triangle-pulse {
      0%, 100% { transform: scale(1); }
      50% { transform: scale(1.2); }
    }
    .triangle-widget-panel {
      position: absolute;
      ${CONFIG.position.includes('bottom') ? 'bottom: 72px;' : 'top: 72px;'}
      ${CONFIG.position.includes('right') ? 'right: 0;' : 'left: 0;'}
      width: 360px;
      max-height: 80vh;
      background: #111118;
      border: 1px solid rgba(255,255,255,0.08);
      border-radius: 20px;
      padding: 24px;
      opacity: 0;
      visibility: hidden;
      transform: translateY(12px) scale(0.95);
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      box-shadow: 0 25px 80px rgba(0,0,0,0.6);
      overflow-y: auto;
    }
    .triangle-widget-panel.open {
      opacity: 1;
      visibility: visible;
      transform: translateY(0) scale(1);
    }
    .triangle-widget-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 20px;
    }
    .triangle-widget-header h2 {
      font-size: 18px;
      font-weight: 700;
      color: #fff;
      margin: 0;
    }
    .triangle-widget-close {
      background: none;
      border: none;
      color: #666;
      cursor: pointer;
      padding: 4px;
      font-size: 20px;
      line-height: 1;
    }
    .triangle-widget-close:hover {
      color: #fff;
    }
    .triangle-score-ring {
      width: 120px;
      height: 120px;
      margin: 0 auto 20px;
      position: relative;
    }
    .triangle-score-ring svg {
      transform: rotate(-90deg);
    }
    .triangle-score-ring circle {
      fill: none;
      stroke-width: 8;
    }
    .triangle-score-ring .bg {
      stroke: rgba(255,255,255,0.05);
    }
    .triangle-score-ring .progress {
      stroke: ${CONFIG.primaryColor};
      stroke-linecap: round;
      transition: stroke-dashoffset 1s ease;
    }
    .triangle-score-text {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      text-align: center;
    }
    .triangle-score-text .score {
      font-size: 36px;
      font-weight: 800;
      color: #fff;
      line-height: 1;
    }
    .triangle-score-text .label {
      font-size: 11px;
      color: #666;
      text-transform: uppercase;
      letter-spacing: 1px;
    }
    .triangle-features-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
      margin-bottom: 20px;
    }
    .triangle-feature-btn {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      padding: 14px 8px;
      background: rgba(255,255,255,0.03);
      border: 1px solid rgba(255,255,255,0.06);
      border-radius: 12px;
      color: #aaa;
      cursor: pointer;
      font-size: 12px;
      transition: all 0.2s;
      text-align: center;
    }
    .triangle-feature-btn:hover {
      background: rgba(0,212,170,0.08);
      border-color: rgba(0,212,170,0.3);
      color: #fff;
    }
    .triangle-feature-btn.active {
      background: rgba(0,212,170,0.15);
      border-color: ${CONFIG.primaryColor};
      color: ${CONFIG.primaryColor};
    }
    .triangle-feature-btn svg {
      width: 24px;
      height: 24px;
    }
    .triangle-scan-btn {
      width: 100%;
      padding: 14px;
      background: linear-gradient(135deg, #FF6B35, #E55A2B);
      color: #fff;
      border: none;
      border-radius: 12px;
      font-size: 15px;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.2s;
      margin-bottom: 12px;
    }
    .triangle-scan-btn:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 25px rgba(255,107,53,0.3);
    }
    .triangle-powered {
      text-align: center;
      font-size: 11px;
      color: #444;
    }
    .triangle-powered a {
      color: ${CONFIG.primaryColor};
      text-decoration: none;
    }
    @media (max-width: 480px) {
      .triangle-widget-panel {
        width: calc(100vw - 48px);
        left: 24px !important;
        right: 24px !important;
      }
    }
  `;
  document.head.appendChild(styles);

  // Create widget
  const container = document.createElement('div');
  container.className = 'triangle-widget-container';
  container.innerHTML = `
    <button class="triangle-widget-toggle" aria-label="Open accessibility options" title="Accessibility Options (Ctrl+Shift+A)">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10"/>
        <path d="M12 8v8M8 12h8"/>
      </svg>
      <span class="triangle-widget-badge" style="display:none">!</span>
    </button>
    <div class="triangle-widget-panel" role="dialog" aria-label="Accessibility Options" aria-hidden="true">
      <div class="triangle-widget-header">
        <h2>Accessibility</h2>
        <button class="triangle-widget-close" aria-label="Close">&times;</button>
      </div>
      <div class="triangle-score-ring">
        <svg width="120" height="120" viewBox="0 0 120 120">
          <circle class="bg" cx="60" cy="60" r="52"/>
          <circle class="progress" cx="60" cy="60" r="52" stroke-dasharray="326.73" stroke-dashoffset="326.73"/>
        </svg>
        <div class="triangle-score-text">
          <div class="score">--</div>
          <div class="label">Score</div>
        </div>
      </div>
      <div class="triangle-features-grid">
        <button class="triangle-feature-btn" data-feature="high-contrast" aria-pressed="false">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 2a10 10 0 0 1 0 20z"/></svg>
          <span>High Contrast</span>
        </button>
        <button class="triangle-feature-btn" data-feature="large-text" aria-pressed="false">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7V4h16v3M9 20h6M12 4v16"/></svg>
          <span>Large Text</span>
        </button>
        <button class="triangle-feature-btn" data-feature="dyslexia" aria-pressed="false">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
          <span>Dyslexia Font</span>
        </button>
        <button class="triangle-feature-btn" data-feature="reduce-motion" aria-pressed="false">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 4v16M5 8v8M9 4v16M13 8v8M17 4v16M21 8v8"/></svg>
          <span>Reduce Motion</span>
        </button>
        <button class="triangle-feature-btn" data-feature="reading-guide" aria-pressed="false">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
          <span>Reading Guide</span>
        </button>
        <button class="triangle-feature-btn" data-feature="focus-mode" aria-pressed="false">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg>
          <span>Focus Mode</span>
        </button>
      </div>
      <button class="triangle-scan-btn">Scan This Page</button>
      <div class="triangle-powered">
        Powered by <a href="https://triangleaccessibility.com" target="_blank">Triangle Accessibility</a>
      </div>
    </div>
  `;
  document.body.appendChild(container);

  // Event handlers
  const toggle = container.querySelector('.triangle-widget-toggle');
  const panel = container.querySelector('.triangle-widget-panel');
  const closeBtn = container.querySelector('.triangle-widget-close');
  const scoreCircle = container.querySelector('.triangle-score-ring .progress');
  const scoreText = container.querySelector('.triangle-score-text .score');
  let isOpen = false;

  function setScore(score) {
    const circumference = 2 * Math.PI * 52;
    const offset = circumference - (score / 100) * circumference;
    scoreCircle.style.strokeDashoffset = offset;
    scoreText.textContent = score;

    const color = score >= 90 ? '#00D4AA' : score >= 70 ? '#FFCC00' : '#FF4444';
    scoreCircle.style.stroke = color;
    scoreText.style.color = color;

    if (score < 70) {
      container.querySelector('.triangle-widget-badge').style.display = 'flex';
    }
  }

  toggle.addEventListener('click', () => {
    isOpen = !isOpen;
    panel.classList.toggle('open', isOpen);
    panel.setAttribute('aria-hidden', !isOpen);
    toggle.setAttribute('aria-expanded', isOpen);
  });

  closeBtn.addEventListener('click', () => {
    isOpen = false;
    panel.classList.remove('open');
    panel.setAttribute('aria-hidden', true);
  });

  // Feature toggles
  const features = {};
  container.querySelectorAll('[data-feature]').forEach(btn => {
    btn.addEventListener('click', () => {
      const feature = btn.dataset.feature;
      features[feature] = !features[feature];
      btn.setAttribute('aria-pressed', features[feature]);
      btn.classList.toggle('active', features[feature]);
      applyFeature(feature, features[feature]);
    });
  });

  function applyFeature(feature, enabled) {
    const body = document.body;
    switch(feature) {
      case 'high-contrast':
        body.style.filter = enabled ? 'contrast(1.5) saturate(1.2)' : '';
        break;
      case 'large-text':
        body.style.fontSize = enabled ? '118%' : '';
        break;
      case 'dyslexia':
        body.style.fontFamily = enabled ? 'OpenDyslexic, Comic Sans MS, cursive' : '';
        body.style.letterSpacing = enabled ? '0.05em' : '';
        body.style.wordSpacing = enabled ? '0.15em' : '';
        break;
      case 'reduce-motion':
        body.style.setProperty('--animation-duration', enabled ? '0.01ms' : '');
        const style = document.createElement('style');
        style.id = 'triangle-reduce-motion';
        style.textContent = enabled 
          ? '*,*::before,*::after{animation-duration:0.01ms!important;animation-iteration-count:1!important;transition-duration:0.01ms!important}' 
          : '';
        const existing = document.getElementById('triangle-reduce-motion');
        if (existing) existing.remove();
        if (enabled) document.head.appendChild(style);
        break;
      case 'reading-guide':
        toggleReadingGuide(enabled);
        break;
      case 'focus-mode':
        body.classList.toggle('triangle-focus-mode', enabled);
        if (enabled) {
          const focusStyle = document.createElement('style');
          focusStyle.id = 'triangle-focus-mode';
          focusStyle.textContent = `
            *:not(:focus) { opacity: 0.3 !important; filter: blur(1px) !important; }
            *:focus, *:focus * { opacity: 1 !important; filter: none !important; }
          `;
          document.head.appendChild(focusStyle);
        } else {
          document.getElementById('triangle-focus-mode')?.remove();
        }
        break;
    }
  }

  function toggleReadingGuide(enabled) {
    let guide = document.getElementById('triangle-reading-guide');
    if (enabled) {
      if (!guide) {
        guide = document.createElement('div');
        guide.id = 'triangle-reading-guide';
        guide.style.cssText = `
          position: fixed;
          left: 0;
          right: 0;
          height: 48px;
          background: linear-gradient(to bottom, rgba(0,212,170,0.08), rgba(0,212,170,0.15) 40%, rgba(0,212,170,0.15) 60%, rgba(0,212,170,0.08));
          border-top: 2px solid ${CONFIG.primaryColor};
          border-bottom: 2px solid ${CONFIG.primaryColor};
          pointer-events: none;
          z-index: 999998;
          transition: top 0.05s linear;
          backdrop-filter: blur(2px);
        `;
        document.body.appendChild(guide);
      }
      document.addEventListener('mousemove', moveGuide);
    } else {
      guide?.remove();
      document.removeEventListener('mousemove', moveGuide);
    }
  }

  function moveGuide(e) {
    const guide = document.getElementById('triangle-reading-guide');
    if (guide) guide.style.top = `${e.clientY - 24}px`;
  }

  // Scan button
  container.querySelector('.triangle-scan-btn').addEventListener('click', () => {
    // Simple scan — count images without alt, forms without labels, etc.
    let score = 100;
    const issues = [];

    document.querySelectorAll('img:not([alt]):not([aria-hidden]):not([role="presentation"])').forEach(img => {
      score -= 3;
      issues.push('Image missing alt text');
    });

    document.querySelectorAll('input, select, textarea').forEach(input => {
      if (!input.id || !document.querySelector(`label[for="${input.id}"]`)) {
        if (!input.getAttribute('aria-label') && !input.getAttribute('aria-labelledby')) {
          score -= 2;
          issues.push('Form input missing label');
        }
      }
    });

    if (!document.documentElement.lang) {
      score -= 5;
      issues.push('Page missing lang attribute');
    }

    setScore(Math.max(0, score));

    // Send to API
    fetch(`${CONFIG.apiUrl}/suite/scan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: window.location.href,
        score,
        issues: issues.slice(0, 10),
        userAgent: navigator.userAgent,
        timestamp: new Date().toISOString()
      })
    }).catch(() => {});
  });

  // Auto-scan on load
  if (CONFIG.autoScan) {
    setTimeout(() => {
      container.querySelector('.triangle-scan-btn').click();
    }, 3000);
  }

  // Keyboard shortcut
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.shiftKey && e.key === 'A') {
      e.preventDefault();
      toggle.click();
    }
  });

})();
