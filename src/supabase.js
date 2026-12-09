// Talks to the app's own /api/state endpoint; the Supabase secret key lives only on the server.

export async function loadRemote() {
  try {
    const r = await fetch('/api/state');
    if (!r.ok) { console.info('[sync] load unavailable (' + r.status + '), using local storage'); return null; }
    return (await r.json()).data;
  } catch (e) {
    console.info('[sync] server unreachable, using local storage');
    return null;
  }
}

export async function saveRemote(obj) {
  try {
    const r = await fetch('/api/state', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data: obj }),
    });
    if (!r.ok) console.info('[sync] save failed (' + r.status + ')');
    return r.ok;
  } catch (e) {
    return false;
  }
}
