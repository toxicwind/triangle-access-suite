# Triangle Accessibility Suite

## Real-Time Accessibility Scanner, Browser Extension, WordPress Plugin & Embeddable Widget

**Domain:** [suite.triangleaccessibility.com](https://suite.triangleaccessibility.com)  
**Main Site:** [triangleaccessibility.com](https://triangleaccessibility.com)  
**Author:** Triangle Accessibility (Research Triangle, NC)  
**License:** GPL-2.0+

---

## Components

### 1. Browser Extension (Chrome/Firefox/Edge)

Real-time DOM scanner with 10 accessibility rules, visual overlays, and auto-fix.

```bash
cd src/extension
# Load as unpacked extension in chrome://extensions
```

**Features:**
- **10 Rules:** img-alt, heading-order, color-contrast, form-label, keyboard-focus, landmarks, skip-link, lang-attribute, link-text, table-headers
- **Auto-Fix:** Programmatically fixes issues (adds alt text, labels, tabindex, scope attributes)
- **Visual Overlays:** Focus indicators, heading badges, landmark labels
- **Screen Reader Simulator:** Keyboard-navigable announcement system
- **Accessibility Widget:** High contrast, large text, dyslexia font, reduce motion, reading ruler, focus mode
- **Keyboard Shortcuts:** Ctrl+Shift+A (open), Ctrl+Shift+H (high contrast), Ctrl+Shift+S (screen reader)

### 2. Standalone Widget (Embeddable)

Drop one script tag on any website:

```html
<script src="https://triangleaccessibility.com/suite/widget.js"
        data-position="bottom-right"
        data-color="#00D4AA"
        data-auto-scan="true"
        async></script>
```

**Features:**
- Floating accessibility toolbar
- 6 toggle features: high contrast, large text, dyslexia font, reduce motion, reading guide, focus mode
- Auto-scan on page load
- Score display with animated ring
- Sends scan data to Triangle API

### 3. WordPress Plugin

Full WordPress integration with admin dashboard.

```bash
# Upload src/wp-plugin/ to /wp-content/plugins/
# Activate "Triangle Accessibility Suite" in WP Admin
```

**Features:**
- Admin dashboard with scan history
- Settings page (API key, position, colors, feature toggles)
- REST API endpoint for scan storage
- Auto-forwards scans to Triangle API
- Shortcode: `[triangle_accessibility_suite]`

### 4. Dashboard (Next.js)

Monitor all your websites from one place.

```bash
cd src/dashboard
npm install
npm run dev
```

**Features:**
- Site list with scores, issues, trends
- Aggregate statistics
- One-click remediation ordering
- Scan history with filtering

---

## API Integration

The Suite connects to the main Triangle Accessibility platform:

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/v1/suite/scan` | POST | Submit scan results |
| `/api/v1/suite/scans` | GET | Get scan history |
| `/api/v1/suite/sites` | GET | List monitored sites |
| `/api/v1/suite/sites/:url` | GET | Get site summary |
| `/api/v1/suite/quote-from-scan` | POST | Generate quote from scan |
| `/api/v1/suite/health` | GET | Health check |

---

## Directory Structure

```
triangle-access-suite/
├── src/
│   ├── extension/          # Browser extension (Manifest V3)
│   │   ├── manifest.json
│   │   ├── content.js      # Core scanner engine
│   │   ├── background.js   # Service worker
│   │   ├── popup.html/css/js
│   │   └── icons/
│   ├── widget/             # Standalone embeddable widget
│   │   └── widget.js
│   ├── wp-plugin/          # WordPress plugin
│   │   ├── triangle-accessibility-suite.php
│   │   └── assets/
│   ├── dashboard/          # Next.js dashboard app
│   │   ├── app/
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx
│   │   │   └── globals.css
│   │   └── next.config.ts
│   └── api/                # API routes (in main project)
│       └── suite.ts
├── assets/                 # Shared assets
├── docs/                   # Documentation
├── tests/                  # Test suite
└── package.json
```

---

## Quick Start

```bash
# Clone
git clone https://github.com/toxicwind/triangle-access-suite.git
cd triangle-access-suite

# Install dashboard dependencies
npm install

# Run dashboard dev server
npm run dev

# Build browser extension
npm run extension:build

# Build WordPress plugin
npm run wp:build
```

---

## Security

- All scan data is encrypted in transit (HTTPS)
- API keys required for dashboard write access
- No PII collected — only URL, score, and issue types
- CSP headers on all endpoints

---

## License

GPL-2.0+. See LICENSE file for details.
