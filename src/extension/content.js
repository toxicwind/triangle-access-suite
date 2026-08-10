// Triangle Accessibility Suite — Content Script
// Real-time DOM accessibility scanner, visual overlays, live fixes

(function() {
  'use strict';

  // Prevent double-injection
  if (window.__TRIANGLE_ACCESSIBILITY_SUITE__) return;
  window.__TRIANGLE_ACCESSIBILITY_SUITE__ = true;

  const CONFIG = {
    scanInterval: 2000,
    highlightDuration: 5000,
    colors: {
      critical: '#FF4444',
      serious: '#FF8800',
      moderate: '#FFCC00',
      minor: '#00CCFF',
      pass: '#00D4AA'
    }
  };

  // ── Accessibility Rule Engine ──────────────────────────────────────────────
  const RULES = {
    // Images
    'img-alt': {
      id: 'img-alt',
      impact: 'critical',
      description: 'Images must have alt text',
      wcag: '1.1.1',
      test: (el) => {
        if (el.tagName !== 'IMG') return null;
        const alt = el.getAttribute('alt');
        const ariaLabel = el.getAttribute('aria-label');
        const ariaLabelledBy = el.getAttribute('aria-labelledby');
        const role = el.getAttribute('role');
        const isDecorative = role === 'presentation' || role === 'none' || el.hasAttribute('aria-hidden');

        if (isDecorative) return { pass: true };
        if (alt === null && !ariaLabel && !ariaLabelledBy) {
          return {
            pass: false,
            message: 'Image missing alt text',
            fix: () => { el.setAttribute('alt', ''); }
          };
        }
        if (alt === '') {
          return {
            pass: false,
            message: 'Image has empty alt (may be decorative, verify)',
            warning: true
          };
        }
        return { pass: true };
      }
    },

    // Headings
    'heading-order': {
      id: 'heading-order',
      impact: 'serious',
      description: 'Heading levels must not skip',
      wcag: '1.3.1',
      test: () => {
        const headings = Array.from(document.querySelectorAll('h1, h2, h3, h4, h5, h6'));
        let lastLevel = 0;
        const issues = [];

        headings.forEach((h, i) => {
          const level = parseInt(h.tagName[1]);
          if (level > lastLevel + 1) {
            issues.push({
              element: h,
              message: `Heading level skips from H${lastLevel} to H${level}`,
              fix: () => {
                const newTag = `h${lastLevel + 1}`;
                const newEl = document.createElement(newTag);
                newEl.innerHTML = h.innerHTML;
                Array.from(h.attributes).forEach(a => newEl.setAttribute(a.name, a.value));
                h.parentNode.replaceChild(newEl, h);
              }
            });
          }
          lastLevel = level;
        });

        return issues.length === 0 ? { pass: true } : { pass: false, issues };
      }
    },

    // Color Contrast
    'color-contrast': {
      id: 'color-contrast',
      impact: 'serious',
      description: 'Text must meet WCAG 2.2 AA contrast ratios (4.5:1 normal, 3:1 large)',
      wcag: '1.4.3',
      test: (el) => {
        if (el.children.length > 0) return null; // Skip containers
        const style = window.getComputedStyle(el);
        const color = style.color;
        const bgColor = style.backgroundColor;

        // Calculate luminance
        const getLuminance = (rgb) => {
          const [r, g, b] = rgb.match(/\d+/g).map(Number).map(c => {
            c /= 255;
            return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
          });
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };

        try {
          const lum1 = getLuminance(color);
          const lum2 = getLuminance(bgColor);
          const ratio = (Math.max(lum1, lum2) + 0.05) / (Math.min(lum1, lum2) + 0.05);

          const fontSize = parseFloat(style.fontSize);
          const isLarge = fontSize >= 18 || (fontSize >= 14 && style.fontWeight >= 700);
          const threshold = isLarge ? 3 : 4.5;

          if (ratio < threshold) {
            return {
              pass: false,
              message: `Contrast ratio ${ratio.toFixed(2)}:1 (needs ${threshold}:1)`,
              ratio: ratio.toFixed(2),
              fix: () => {
                // Suggest darker color
                el.style.color = '#FFFFFF';
                el.style.backgroundColor = '#000000';
              }
            };
          }
          return { pass: true, ratio: ratio.toFixed(2) };
        } catch (e) {
          return null;
        }
      }
    },

    // Form Labels
    'form-label': {
      id: 'form-label',
      impact: 'critical',
      description: 'Form inputs must have labels',
      wcag: '1.3.1',
      test: (el) => {
        const labelable = ['INPUT', 'SELECT', 'TEXTAREA'];
        if (!labelable.includes(el.tagName)) return null;
        if (el.type === 'hidden' || el.type === 'button' || el.type === 'submit' || el.type === 'reset') return null;

        const id = el.id;
        const ariaLabel = el.getAttribute('aria-label');
        const ariaLabelledBy = el.getAttribute('aria-labelledby');
        const hasLabel = id && document.querySelector(`label[for="${id}"]`);
        const wrapped = el.closest('label');
        const placeholder = el.placeholder;

        if (!hasLabel && !wrapped && !ariaLabel && !ariaLabelledBy) {
          return {
            pass: false,
            message: 'Form input missing label',
            fix: () => {
              const label = document.createElement('label');
              label.textContent = placeholder || 'Label';
              label.setAttribute('for', id || `ta-fix-${Date.now()}`);
              if (!id) el.id = label.htmlFor;
              el.parentNode.insertBefore(label, el);
            }
          };
        }
        return { pass: true };
      }
    },

    // Keyboard Navigation
    'keyboard-focus': {
      id: 'keyboard-focus',
      impact: 'serious',
      description: 'Interactive elements must be keyboard accessible',
      wcag: '2.1.1',
      test: (el) => {
        const interactive = ['A', 'BUTTON', 'INPUT', 'SELECT', 'TEXTAREA'];
        const isInteractive = interactive.includes(el.tagName) || el.onclick || el.getAttribute('tabindex') === '0';
        const isFocusable = !el.disabled && !el.hasAttribute('aria-hidden');

        if (isInteractive && !isFocusable) {
          return {
            pass: false,
            message: 'Interactive element not keyboard accessible',
            fix: () => { el.setAttribute('tabindex', '0'); }
          };
        }
        return { pass: true };
      }
    },

    // ARIA Landmarks
    'landmarks': {
      id: 'landmarks',
      impact: 'moderate',
      description: 'Page should have ARIA landmarks',
      wcag: '1.3.1',
      test: () => {
        const landmarks = document.querySelectorAll('main, [role="main"], nav, [role="navigation"], aside, [role="complementary"]');
        if (landmarks.length === 0) {
          return {
            pass: false,
            message: 'No ARIA landmarks found',
            fix: () => {
              const main = document.querySelector('main') || document.querySelector('article') || document.body;
              if (main && !main.hasAttribute('role')) main.setAttribute('role', 'main');
            }
          };
        }
        return { pass: true, landmarks: landmarks.length };
      }
    },

    // Skip Link
    'skip-link': {
      id: 'skip-link',
      impact: 'moderate',
      description: 'Page should have a skip navigation link',
      wcag: '2.4.1',
      test: () => {
        const skipLink = document.querySelector('a[href^="#"]:not([href="#"])');
        const hasSkip = skipLink && skipLink.textContent.toLowerCase().includes('skip');

        if (!hasSkip) {
          return {
            pass: false,
            message: 'No skip navigation link found',
            fix: () => {
              const link = document.createElement('a');
              link.href = '#main-content';
              link.textContent = 'Skip to main content';
              link.className = 'ta-skip-link';
              link.style.cssText = 'position:absolute;left:-9999px;z-index:9999;padding:8px 16px;background:#00D4AA;color:#0A0A0F;font-weight:bold;text-decoration:none;';
              link.addEventListener('focus', () => { link.style.left = '8px'; link.style.top = '8px'; });
              link.addEventListener('blur', () => { link.style.left = '-9999px'; });
              document.body.prepend(link);
            }
          };
        }
        return { pass: true };
      }
    },

    // Language Attribute
    'lang-attribute': {
      id: 'lang-attribute',
      impact: 'moderate',
      description: 'HTML element must have lang attribute',
      wcag: '3.1.1',
      test: () => {
        const html = document.documentElement;
        if (!html.hasAttribute('lang')) {
          return {
            pass: false,
            message: 'HTML element missing lang attribute',
            fix: () => { html.setAttribute('lang', 'en'); }
          };
        }
        return { pass: true };
      }
    },

    // Link Text
    'link-text': {
      id: 'link-text',
      impact: 'serious',
      description: 'Links must have descriptive text',
      wcag: '2.4.4',
      test: (el) => {
        if (el.tagName !== 'A') return null;
        const text = el.textContent.trim();
        const ariaLabel = el.getAttribute('aria-label');
        const badTexts = ['click here', 'read more', 'learn more', 'here', 'link', 'click'];

        if (!text && !ariaLabel) {
          return { pass: false, message: 'Link has no text' };
        }
        if (badTexts.some(b => text.toLowerCase().includes(b))) {
          return {
            pass: false,
            message: 'Link text is not descriptive',
            warning: true
          };
        }
        return { pass: true };
      }
    },

    // Table Headers
    'table-headers': {
      id: 'table-headers',
      impact: 'serious',
      description: 'Data tables must have header cells',
      wcag: '1.3.1',
      test: (el) => {
        if (el.tagName !== 'TABLE') return null;
        const headers = el.querySelectorAll('th');
        const scopeHeaders = el.querySelectorAll('th[scope]');

        if (headers.length === 0) {
          return {
            pass: false,
            message: 'Table has no header cells',
            fix: () => {
              const firstRow = el.querySelector('tr');
              if (firstRow) {
                Array.from(firstRow.children).forEach(cell => {
                  if (cell.tagName === 'TD') {
                    const th = document.createElement('th');
                    th.innerHTML = cell.innerHTML;
                    th.setAttribute('scope', 'col');
                    cell.parentNode.replaceChild(th, cell);
                  }
                });
              }
            }
          };
        }
        if (scopeHeaders.length === 0 && headers.length > 0) {
          return {
            pass: false,
            message: 'Table headers missing scope attribute',
            fix: () => {
              headers.forEach(th => {
                if (!th.hasAttribute('scope')) {
                  th.setAttribute('scope', 'col');
                }
              });
            }
          };
        }
        return { pass: true };
      }
    }
  };

  // ── Scanner Engine ─────────────────────────────────────────────────────────
  class AccessibilityScanner {
    constructor() {
      this.results = [];
      this.isScanning = false;
      this.overlay = null;
    }

    scan() {
      if (this.isScanning) return;
      this.isScanning = true;
      this.results = [];

      const allElements = document.querySelectorAll('*');

      Object.values(RULES).forEach(rule => {
        if (rule.test.length === 0) {
          // Page-level rule
          const result = rule.test();
          if (result && !result.pass) {
            this.results.push({ ...rule, ...result, element: null });
          }
        } else {
          // Element-level rule
          allElements.forEach(el => {
            try {
              const result = rule.test(el);
              if (result && !result.pass) {
                this.results.push({ ...rule, ...result, element: el });
                this.highlightElement(el, rule.impact);
              }
            } catch (e) {}
          });
        }
      });

      this.isScanning = false;
      return this.getSummary();
    }

    getSummary() {
      const counts = { critical: 0, serious: 0, moderate: 0, minor: 0, pass: 0 };
      this.results.forEach(r => { counts[r.impact]++; });

      const score = Math.max(0, 100 - (counts.critical * 10 + counts.serious * 7 + counts.moderate * 4 + counts.minor * 1));

      return {
        score,
        counts,
        totalIssues: this.results.length,
        results: this.results.map(r => ({
          id: r.id,
          impact: r.impact,
          description: r.description,
          message: r.message,
          wcag: r.wcag,
          warning: r.warning || false,
          selector: r.element ? this.getSelector(r.element) : null
        }))
      };
    }

    getSelector(el) {
      if (el.id) return `#${el.id}`;
      if (el.className) return `.${el.className.split(' ')[0]}`;
      return el.tagName.toLowerCase();
    }

    highlightElement(el, impact) {
      const color = CONFIG.colors[impact] || CONFIG.colors.minor;
      const originalOutline = el.style.outline;
      const originalPosition = el.style.position;

      el.style.outline = `3px solid ${color}`;
      el.style.outlineOffset = '2px';
      el.style.position = 'relative';

      // Add tooltip
      const tooltip = document.createElement('div');
      tooltip.className = 'ta-highlight-tooltip';
      tooltip.textContent = impact.toUpperCase();
      tooltip.style.cssText = `
        position: absolute;
        top: -24px;
        left: 0;
        background: ${color};
        color: #0A0A0F;
        padding: 2px 8px;
        font-size: 10px;
        font-weight: bold;
        border-radius: 4px;
        z-index: 999999;
        white-space: nowrap;
      `;
      el.appendChild(tooltip);

      setTimeout(() => {
        el.style.outline = originalOutline;
        el.style.position = originalPosition;
        if (tooltip.parentNode) tooltip.remove();
      }, CONFIG.highlightDuration);
    }

    autoFix() {
      let fixed = 0;
      this.results.forEach(result => {
        if (result.fix && !result.warning) {
          try {
            result.fix();
            fixed++;
          } catch (e) {}
        }
      });
      return fixed;
    }
  }

  // ── Visual Overlays ────────────────────────────────────────────────────────
  class VisualOverlays {
    static showFocusIndicator() {
      const style = document.createElement('style');
      style.id = 'ta-focus-indicator';
      style.textContent = `
        *:focus {
          outline: 3px solid #00D4AA !important;
          outline-offset: 2px !important;
        }
      `;
      document.head.appendChild(style);
    }

    static showHeadingOutline() {
      document.querySelectorAll('h1, h2, h3, h4, h5, h6').forEach(h => {
        const level = h.tagName[1];
        const badge = document.createElement('span');
        badge.textContent = `H${level}`;
        badge.style.cssText = `
          position: absolute;
          top: -20px;
          right: 0;
          background: #00D4AA;
          color: #0A0A0F;
          padding: 2px 6px;
          font-size: 11px;
          font-weight: bold;
          border-radius: 4px;
          z-index: 999999;
        `;
        h.style.position = 'relative';
        h.appendChild(badge);
      });
    }

    static showLandmarks() {
      const landmarks = {
        'main': '#00D4AA',
        'navigation': '#FF6B35',
        'complementary': '#FFCC00',
        'contentinfo': '#FF4444',
        'search': '#00CCFF',
        'article': '#AA66FF'
      };

      Object.entries(landmarks).forEach(([role, color]) => {
        document.querySelectorAll(`[role="${role}"], ${role}`).forEach(el => {
          el.style.outline = `2px dashed ${color}`;
          el.style.outlineOffset = '4px';

          const label = document.createElement('div');
          label.textContent = role.toUpperCase();
          label.style.cssText = `
            position: fixed;
            background: ${color};
            color: #0A0A0F;
            padding: 4px 8px;
            font-size: 12px;
            font-weight: bold;
            border-radius: 4px;
            z-index: 999999;
          `;
          const rect = el.getBoundingClientRect();
          label.style.top = `${rect.top + window.scrollY}px`;
          label.style.left = `${rect.left + window.scrollX}px`;
          document.body.appendChild(label);
        });
      });
    }
  }

  // ── Screen Reader Simulator ────────────────────────────────────────────────
  class ScreenReaderSimulator {
    static announce(message, priority = 'polite') {
      const liveRegion = document.createElement('div');
      liveRegion.setAttribute('role', 'status');
      liveRegion.setAttribute('aria-live', priority);
      liveRegion.setAttribute('aria-atomic', 'true');
      liveRegion.className = 'ta-sr-only';
      liveRegion.style.cssText = 'position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden;';
      liveRegion.textContent = message;
      document.body.appendChild(liveRegion);
      setTimeout(() => liveRegion.remove(), 1000);
    }

    static simulateNavigation() {
      let index = 0;
      const focusables = Array.from(document.querySelectorAll('a, button, input, select, textarea, [tabindex]:not([tabindex="-1"])'));

      const announceNext = () => {
        if (index >= focusables.length) index = 0;
        const el = focusables[index];
        el.focus();

        let description = el.tagName.toLowerCase();
        if (el.textContent) description += `: ${el.textContent.trim().slice(0, 50)}`;
        if (el.getAttribute('aria-label')) description += `, ${el.getAttribute('aria-label')}`;

        this.announce(`${index + 1} of ${focusables.length}, ${description}`);
        index++;
      };

      document.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown' && e.ctrlKey && e.shiftKey) {
          e.preventDefault();
          announceNext();
        }
      });
    }
  }

  // ── Accessibility Widget ───────────────────────────────────────────────────
  class AccessibilityWidget {
    constructor() {
      this.container = null;
      this.isOpen = false;
      this.features = {
        highContrast: false,
        largeText: false,
        dyslexiaFont: false,
        reducedMotion: false,
        lineHeight: false,
        wordSpacing: false,
        readingRuler: false,
        textToSpeech: false
      };
    }

    inject() {
      if (document.getElementById('ta-accessibility-widget')) return;

      this.container = document.createElement('div');
      this.container.id = 'ta-accessibility-widget';
      this.container.innerHTML = `
        <button id="ta-widget-toggle" aria-label="Open accessibility options" title="Accessibility Options">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/>
            <path d="M12 8v8M8 12h8"/>
          </svg>
        </button>
        <div id="ta-widget-panel" role="dialog" aria-label="Accessibility Options" aria-hidden="true">
          <h3>Accessibility Options</h3>
          <div class="ta-widget-grid">
            <button data-feature="highContrast" aria-pressed="false">
              <span>High Contrast</span>
            </button>
            <button data-feature="largeText" aria-pressed="false">
              <span>Large Text</span>
            </button>
            <button data-feature="dyslexiaFont" aria-pressed="false">
              <span>Dyslexia Font</span>
            </button>
            <button data-feature="reducedMotion" aria-pressed="false">
              <span>Reduced Motion</span>
            </button>
            <button data-feature="lineHeight" aria-pressed="false">
              <span>Line Height</span>
            </button>
            <button data-feature="wordSpacing" aria-pressed="false">
              <span>Word Spacing</span>
            </button>
            <button data-feature="readingRuler" aria-pressed="false">
              <span>Reading Ruler</span>
            </button>
            <button data-feature="textToSpeech" aria-pressed="false">
              <span>Text to Speech</span>
            </button>
          </div>
          <div class="ta-widget-actions">
            <button id="ta-scan-page">Scan Page</button>
            <button id="ta-auto-fix">Auto Fix Issues</button>
          </div>
          <div id="ta-scan-results"></div>
        </div>
      `;

      document.body.appendChild(this.container);
      this.attachEvents();
    }

    attachEvents() {
      const toggle = document.getElementById('ta-widget-toggle');
      const panel = document.getElementById('ta-widget-panel');

      toggle.addEventListener('click', () => {
        this.isOpen = !this.isOpen;
        panel.classList.toggle('open', this.isOpen);
        panel.setAttribute('aria-hidden', !this.isOpen);
        toggle.setAttribute('aria-expanded', this.isOpen);
      });

      panel.querySelectorAll('[data-feature]').forEach(btn => {
        btn.addEventListener('click', () => {
          const feature = btn.dataset.feature;
          this.features[feature] = !this.features[feature];
          btn.setAttribute('aria-pressed', this.features[feature]);
          btn.classList.toggle('active', this.features[feature]);
          this.applyFeature(feature, this.features[feature]);
        });
      });

      document.getElementById('ta-scan-page').addEventListener('click', () => {
        const scanner = new AccessibilityScanner();
        const summary = scanner.scan();
        this.showResults(summary);
      });

      document.getElementById('ta-auto-fix').addEventListener('click', () => {
        const scanner = new AccessibilityScanner();
        scanner.scan();
        const fixed = scanner.autoFix();
        ScreenReaderSimulator.announce(`${fixed} issues automatically fixed`);
      });
    }

    applyFeature(feature, enabled) {
      const body = document.body;
      const className = `ta-${feature}`;

      if (enabled) {
        body.classList.add(className);
      } else {
        body.classList.remove(className);
      }

      // Feature-specific logic
      switch(feature) {
        case 'highContrast':
          body.style.filter = enabled ? 'contrast(1.5)' : '';
          break;
        case 'largeText':
          body.style.fontSize = enabled ? '120%' : '';
          break;
        case 'dyslexiaFont':
          body.style.fontFamily = enabled ? 'OpenDyslexic, Comic Sans MS, sans-serif' : '';
          break;
        case 'reducedMotion':
          body.style.setProperty('--animation-duration', enabled ? '0.01ms' : '');
          break;
        case 'lineHeight':
          body.style.lineHeight = enabled ? '2' : '';
          break;
        case 'wordSpacing':
          body.style.wordSpacing = enabled ? '0.25em' : '';
          break;
        case 'readingRuler':
          this.toggleReadingRuler(enabled);
          break;
        case 'textToSpeech':
          if (enabled) this.initTTS();
          break;
      }
    }

    toggleReadingRuler(enabled) {
      let ruler = document.getElementById('ta-reading-ruler');
      if (enabled) {
        if (!ruler) {
          ruler = document.createElement('div');
          ruler.id = 'ta-reading-ruler';
          ruler.style.cssText = `
            position: fixed;
            left: 0;
            right: 0;
            height: 40px;
            background: rgba(0, 212, 170, 0.15);
            border-top: 2px solid #00D4AA;
            border-bottom: 2px solid #00D4AA;
            pointer-events: none;
            z-index: 999998;
            transition: top 0.1s;
          `;
          document.body.appendChild(ruler);
        }
        document.addEventListener('mousemove', this.moveRuler);
      } else {
        if (ruler) ruler.remove();
        document.removeEventListener('mousemove', this.moveRuler);
      }
    }

    moveRuler(e) {
      const ruler = document.getElementById('ta-reading-ruler');
      if (ruler) ruler.style.top = `${e.clientY - 20}px`;
    }

    initTTS() {
      if (!window.speechSynthesis) return;

      document.addEventListener('selectionchange', () => {
        const selection = window.getSelection().toString();
        if (selection.length > 10) {
          const utterance = new SpeechSynthesisUtterance(selection);
          utterance.rate = 0.9;
          utterance.pitch = 1;
          window.speechSynthesis.speak(utterance);
        }
      });
    }

    showResults(summary) {
      const container = document.getElementById('ta-scan-results');
      container.innerHTML = `
        <div class="ta-score">${summary.score}/100</div>
        <div class="ta-counts">
          <span style="color:#FF4444">${summary.counts.critical} critical</span>
          <span style="color:#FF8800">${summary.counts.serious} serious</span>
          <span style="color:#FFCC00">${summary.counts.moderate} moderate</span>
        </div>
        <ul class="ta-issues">
          ${summary.results.slice(0, 10).map(r => `
            <li class="ta-issue-${r.impact}">
              <strong>${r.id}</strong>: ${r.message}
              <small>WCAG ${r.wcag}</small>
            </li>
          `).join('')}
        </ul>
      `;
    }
  }

  // ── Initialize ─────────────────────────────────────────────────────────────
  function init() {
    // Inject widget CSS
    const css = document.createElement('style');
    css.textContent = `
      #ta-accessibility-widget {
        position: fixed;
        bottom: 24px;
        right: 24px;
        z-index: 999999;
        font-family: system-ui, -apple-system, sans-serif;
      }
      #ta-widget-toggle {
        width: 56px;
        height: 56px;
        border-radius: 50%;
        background: #00D4AA;
        color: #0A0A0F;
        border: none;
        cursor: pointer;
        box-shadow: 0 4px 20px rgba(0, 212, 170, 0.3);
        display: flex;
        align-items: center;
        justify-content: center;
        transition: transform 0.2s, box-shadow 0.2s;
      }
      #ta-widget-toggle:hover {
        transform: scale(1.1);
        box-shadow: 0 6px 30px rgba(0, 212, 170, 0.4);
      }
      #ta-widget-panel {
        position: absolute;
        bottom: 72px;
        right: 0;
        width: 320px;
        background: #111118;
        border: 1px solid rgba(255,255,255,0.1);
        border-radius: 16px;
        padding: 20px;
        opacity: 0;
        visibility: hidden;
        transform: translateY(10px);
        transition: all 0.3s;
        box-shadow: 0 20px 60px rgba(0,0,0,0.5);
      }
      #ta-widget-panel.open {
        opacity: 1;
        visibility: visible;
        transform: translateY(0);
      }
      #ta-widget-panel h3 {
        margin: 0 0 16px;
        color: #fff;
        font-size: 16px;
      }
      .ta-widget-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
        margin-bottom: 16px;
      }
      .ta-widget-grid button {
        padding: 12px;
        background: rgba(255,255,255,0.05);
        border: 1px solid rgba(255,255,255,0.1);
        border-radius: 8px;
        color: #ccc;
        cursor: pointer;
        font-size: 12px;
        transition: all 0.2s;
      }
      .ta-widget-grid button:hover {
        background: rgba(0, 212, 170, 0.1);
        border-color: #00D4AA;
      }
      .ta-widget-grid button.active {
        background: rgba(0, 212, 170, 0.2);
        border-color: #00D4AA;
        color: #00D4AA;
      }
      .ta-widget-actions {
        display: flex;
        gap: 8px;
        margin-bottom: 16px;
      }
      .ta-widget-actions button {
        flex: 1;
        padding: 10px;
        background: #FF6B35;
        color: #fff;
        border: none;
        border-radius: 8px;
        cursor: pointer;
        font-weight: 600;
        font-size: 13px;
      }
      .ta-widget-actions button:last-child {
        background: #00D4AA;
        color: #0A0A0F;
      }
      .ta-score {
        font-size: 48px;
        font-weight: bold;
        color: #00D4AA;
        text-align: center;
        margin: 16px 0;
      }
      .ta-counts {
        display: flex;
        gap: 12px;
        justify-content: center;
        margin-bottom: 16px;
        font-size: 12px;
      }
      .ta-issues {
        list-style: none;
        padding: 0;
        margin: 0;
        max-height: 200px;
        overflow-y: auto;
      }
      .ta-issues li {
        padding: 8px;
        margin-bottom: 4px;
        background: rgba(255,255,255,0.03);
        border-radius: 6px;
        font-size: 12px;
        color: #ccc;
      }
      .ta-issues li small {
        display: block;
        color: #666;
        margin-top: 2px;
      }
      .ta-highlight-tooltip {
        animation: ta-fade-in 0.2s;
      }
      @keyframes ta-fade-in {
        from { opacity: 0; transform: translateY(-4px); }
        to { opacity: 1; transform: translateY(0); }
      }
      @media (prefers-reduced-motion: reduce) {
        * { animation-duration: 0.01ms !important; }
      }
    `;
    document.head.appendChild(css);

    // Initialize
    const widget = new AccessibilityWidget();
    widget.inject();

    // Auto-scan on load
    setTimeout(() => {
      const scanner = new AccessibilityScanner();
      const summary = scanner.scan();
      console.log('[Triangle Accessibility Suite] Scan complete:', summary);

      // Send to background script for reporting
      chrome.runtime?.sendMessage?.({
        type: 'ACCESSIBILITY_SCAN',
        url: window.location.href,
        summary
      });
    }, 3000);

    // Message handling from popup/background
    chrome.runtime?.onMessage?.addListener?.((request, sender, sendResponse) => {
      if (request.action === 'SCAN') {
        const scanner = new AccessibilityScanner();
        sendResponse(scanner.scan());
      }
      if (request.action === 'HIGHLIGHT') {
        VisualOverlays.showFocusIndicator();
        sendResponse({ success: true });
      }
      if (request.action === 'LANDMARKS') {
        VisualOverlays.showLandmarks();
        sendResponse({ success: true });
      }
      if (request.action === 'AUTO_FIX') {
        const scanner = new AccessibilityScanner();
        scanner.scan();
        const fixed = scanner.autoFix();
        sendResponse({ fixed });
      }
    });
  }

  // Run when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
