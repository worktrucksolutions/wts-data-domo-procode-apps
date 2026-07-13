/**
 * Starter Domo Pro Code app logic.
 * 1. Add dataset mapping to manifest.json
 * 2. Publish once (domo publish) and set id + proxyId
 * 3. Uncomment loadSampleData() below
 */

const titleEl = document.getElementById('title');
const userEl = document.getElementById('user');
const outputEl = document.getElementById('output');
const dataPanel = document.getElementById('data-panel');

async function init() {
  if (typeof domo === 'undefined') {
    titleEl.textContent = 'Domo SDK not loaded';
    return;
  }

  try {
    const env = domo.env || {};
    userEl.textContent = env.userName || env.userId || 'local dev';
  } catch {
    userEl.textContent = 'local dev (no env)';
  }

  // await loadSampleData();
}

async function loadSampleData() {
  // Requires manifest mapping alias, e.g. "sales"
  const alias = 'sales';

  try {
    const rows = await domo.data.query(alias, { limit: 5 });
    dataPanel.classList.remove('hidden');
    outputEl.textContent = JSON.stringify(rows, null, 2);
  } catch (err) {
    dataPanel.classList.remove('hidden');
    outputEl.textContent = `Query failed: ${err.message || err}`;
  }
}

init();
