// Triangle Accessibility Suite — Popup

document.getElementById('btn-scan').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  try {
    const response = await chrome.tabs.sendMessage(tab.id, { action: 'SCAN' });
    displayResults(response);
  } catch (e) {
    showError('Could not scan page. Make sure it is fully loaded.');
  }
});

document.getElementById('btn-fix').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  try {
    const response = await chrome.tabs.sendMessage(tab.id, { action: 'AUTO_FIX' });
    showMessage(`${response.fixed} issues fixed automatically`);
  } catch (e) {
    showError('Could not fix issues.');
  }
});

document.getElementById('btn-highlight').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  chrome.tabs.sendMessage(tab.id, { action: 'HIGHLIGHT' });
});

document.getElementById('btn-landmarks').addEventListener('click', async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  chrome.tabs.sendMessage(tab.id, { action: 'LANDMARKS' });
});

function displayResults(summary) {
  document.getElementById('score-value').textContent = summary.score;
  document.getElementById('score-label').textContent = 
    summary.score >= 90 ? 'Excellent accessibility' :
    summary.score >= 70 ? 'Good, some improvements needed' :
    summary.score >= 50 ? 'Fair, significant issues found' :
    'Poor, major accessibility barriers';

  const color = summary.score >= 90 ? '#00D4AA' : summary.score >= 70 ? '#FFCC00' : '#FF4444';
  document.querySelector('.score-circle').style.borderColor = color;
  document.getElementById('score-value').style.color = color;

  const list = document.getElementById('issues-list');
  list.innerHTML = summary.results.slice(0, 10).map(r => `
    <div class="issue-item ${r.impact}">
      <div>
        <strong>${r.id}</strong>
        <div>${r.message}</div>
        <small>WCAG ${r.wcag}</small>
      </div>
    </div>
  `).join('');
}

function showMessage(msg) {
  document.getElementById('score-label').textContent = msg;
}

function showError(msg) {
  document.getElementById('score-label').textContent = msg;
  document.getElementById('score-label').style.color = '#FF4444';
}

// Load last scan on open
chrome.storage.local.get(null, (items) => {
  const scans = Object.entries(items)
    .filter(([k]) => k.startsWith('scan_'))
    .sort((a, b) => b[0].localeCompare(a[0]));

  if (scans.length > 0) {
    const lastScan = scans[0][1];
    document.getElementById('score-value').textContent = lastScan.score;
  }
});
