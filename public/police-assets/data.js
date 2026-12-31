// These examples are intentionally fixed, unconnected to the current date or to any agency.
export const samples = [
  ['Road closure', 'On scene', '12:42 PM', '300 W Washington St', 'City Hall', 36.070389, -79.792892, 'A temporary closure redirects vehicles around the block.'],
  ['Bicycle theft', 'Reported', '12:29 PM', '236 E Washington St', 'Galyon Depot', 36.06944, -79.78722, 'Someone reports a missing bicycle near a rack. The report has not been verified.'],
  ['Traffic hazard', 'Reported', '12:08 PM', '408 Bellemeade St', 'First National Bank Field', 36.07667, -79.79472, 'A caller describes debris near a crossing. The exact location is uncertain.'],
  ['Suspicious activity', 'Cleared', '11:51 AM', '130 Summit Ave', 'History Museum', 36.07556, -79.78806, 'Officers finish checking the area. No offense is established.'],
].map(([title, status, time, address, place, lat, lon, description], i) => ({
  id: i + 1, title, status, time, address, place, lat, lon, description, demo: true,
}));

export function mapsSearch(value) {
  const q = value.trim();
  if (!q) return null;
  const point = /^-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?$/.test(q);
  const local = point || /\b(greensboro|nc|north carolina)\b/i.test(q) ? q : q + ', Greensboro, NC';
  return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(local);
}

export function links(row) {
  const coords = row.lat + ',' + row.lon;
  const base = 'https://www.google.com/maps/@?api=1&map_action=';
  return {
    maps: mapsSearch(row.demo ? row.address : coords),
    street: base + 'pano&viewpoint=' + coords,
    satellite: base + 'map&basemap=satellite&zoom=18&center=' + coords,
  };
}

export function filterRows(rows, text, status) {
  const words = text.toLowerCase().trim().split(/\s+/);
  return rows.filter(row => {
    const index = [row.title, row.address, row.place, row.status].join(' ').toLowerCase();
    return (!status || row.status === status) && words.every(word => index.includes(word));
  });
}

export function localTime(date) {
  return new Date(date).toLocaleTimeString('en-US', {
    timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit',
  });
}

export function trafficRows(payload, now = Date.now()) {
  const features = payload?.data?.features;
  const stamp = Date.parse(payload?.retrievedAt);
  if (!Array.isArray(features) || !Number.isFinite(stamp)) throw Error('Invalid traffic feed');
  const rows = [];
  for (const feature of features) {
    const p = feature?.properties;
    if (!p || feature.geometry?.type !== 'Point' || !Array.isArray(feature.geometry.coordinates)) continue;
    const [lon, lat] = feature.geometry.coordinates;
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < 35.8 || lat > 36.35 || lon < -80.15 || lon > -79.4) continue;
    if (p.StartDateTime != null && !(Number(p.StartDateTime) <= now)) continue;
    if (p.EndDateTime != null && !(Number(p.EndDateTime) >= now)) continue;
    const updated = Number(p.LastUpdateDateTime) || 0;
    rows.push({
      lat, lon, updated, title: String(p.EventType || 'Road incident'),
      address: String(p.Road || 'Road location'), place: String(p.Location || 'Guilford County'),
      description: String(p.Reason || p.Condition || p.Detour || 'Check DriveNC for more information.'),
      status: 'NCDOT', time: updated ? new Date(updated).toLocaleString('en-US', {
        timeZone: 'America/New_York', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
      }) : '',
    });
  }
  rows.sort((a, b) => b.updated - a.updated);
  const delayed = payload.status !== 'ready' || now - stamp > 240000;
  return { rows: rows.map((row, i) => ({ ...row, id: i + 1 })), stamp, delayed };
}

// Web Mercator world pixels at a given zoom. No map key or geocoding request.
export function project({ lat, lon }, zoom) {
  const size = 256 * 2 ** zoom;
  return [
    size * (lon + 180) / 360,
    size * (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2,
  ];
}
