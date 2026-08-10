// Triangle Accessibility Suite — Background Service Worker
// Handles scan aggregation, API communication, badge updates

chrome.runtime.onInstalled.addListener(() => {
  console.log('[TAS] Extension installed');

  // Set default settings
  chrome.storage.sync.set({
    autoScan: true,
    showBadge: true,
    apiEndpoint: 'https://triangleaccessibility.com/api/v1',
    apiKey: null
  });
});

// Listen for scan results from content scripts
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'ACCESSIBILITY_SCAN') {
    handleScanResult(request.url, request.summary);
    sendResponse({ received: true });
  }
  return true;
});

async function handleScanResult(url, summary) {
  // Update badge
  const score = summary.score;
  const color = score >= 90 ? '#00D4AA' : score >= 70 ? '#FFCC00' : '#FF4444';
  const text = score.toString();

  chrome.action.setBadgeText({ text });
  chrome.action.setBadgeBackgroundColor({ color });

  // Store scan history
  const key = `scan_${Date.now()}`;
  chrome.storage.local.set({
    [key]: {
      url,
      score,
      counts: summary.counts,
      timestamp: new Date().toISOString()
    }
  });

  // Send to Triangle API if configured
  const { apiKey, apiEndpoint } = await chrome.storage.sync.get(['apiKey', 'apiEndpoint']);
  if (apiKey && apiEndpoint) {
    try {
      await fetch(`${apiEndpoint}/suite/scan`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({ url, summary })
      });
    } catch (e) {
      console.error('[TAS] API sync failed:', e);
    }
  }
}

// Handle tab updates
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.url?.startsWith('http')) {
    // Auto-scan after page load
    chrome.storage.sync.get('autoScan', ({ autoScan }) => {
      if (autoScan) {
        setTimeout(() => {
          chrome.tabs.sendMessage(tabId, { action: 'SCAN' }).catch(() => {});
        }, 2000);
      }
    });
  }
});
