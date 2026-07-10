// Replace with your deployed Apps Script Web App URL
// (Deploy > New deployment > Web app, in the Apps Script editor)
export const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzWtd1NVpDgFh6ycsbO-ku-3oVELVGSSJQkhjnqkd1uSt_CTojijzjqPHu8StxOAW7f/exec';

export async function fetchResults() {
  const res = await fetch(`${APPS_SCRIPT_URL}?action=getResults`);
  if (!res.ok) throw new Error('Failed to load results');
  return res.json();
}

export async function triggerCalculation() {
  const res = await fetch(`${APPS_SCRIPT_URL}?action=runCalculation`);
  if (!res.ok) throw new Error('Failed to run calculation');
  return res.json();
}

export async function fetchConfig() {
  const res = await fetch(`${APPS_SCRIPT_URL}?action=getConfig`);
  if (!res.ok) throw new Error('Failed to load config');
  return res.json();
}

export async function saveConfig(values) {
  const res = await fetch(APPS_SCRIPT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action: 'updateConfig', values }),
  });
  if (!res.ok) throw new Error('Failed to save config');
  return res.json();
}

export async function saveSnapshot(rows) {
  const res = await fetch(APPS_SCRIPT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action: 'saveSnapshot', rows }),
  });
  if (!res.ok) throw new Error('Failed to save snapshot');
  return res.json();
}

export async function fetchSnapshots() {
  const res = await fetch(`${APPS_SCRIPT_URL}?action=getSnapshots`);
  if (!res.ok) throw new Error('Failed to load snapshots');
  return res.json();
}
