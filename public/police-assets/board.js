import { samples, mapsSearch, links, filterRows, localTime, trafficRows, project } from './data.js';

import { template } from './template.js';

class IncidentBoard extends HTMLElement {
  connectedCallback() {
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
    root.innerHTML = template;
    this.cleanup = mount(root, this.hasAttribute('compact'));
  }
  disconnectedCallback() {
    this.cleanup?.();
  }
}
if (!customElements.get('gs-incident-board')) customElements.define('gs-incident-board', IncidentBoard);

function mount(root, embedded) {
  const $ = id => root.getElementById(id);
  root.querySelector('.shell').classList.toggle('embedded', embedded);
  const mobile = matchMedia('(max-width: 760px)');
  const list = $('list');
  const detail = $('detail');
  let demo = true;
  let rows = samples;
  let visible = [];
  let current;
  let focusMap = false;
  let zoom;
  let request;
  let lastPayload;
  let failed = false;
  const web = location.protocol === 'https:' || location.protocol === 'http:';

  function make(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }
  function icon(id) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    const use = document.createElementNS(ns, 'use');
    use.setAttribute('href', '#' + id);
    svg.append(use);
    svg.setAttribute('aria-hidden', 'true');
    return svg;
  }
  function external(label, url, symbol) {
    const a = make('a', 'action', label);
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    if (symbol) a.prepend(icon(symbol));
    return a;
  }
  function details(row) {
    detail.replaceChildren();
    detail.hidden = !row;
    if (!row) return;
    const urls = links(row);
    const heading = make('div', 'line');
    heading.append(make('span', 'tag', row.demo ? 'SIMULATION' : 'NCDOT ROAD REPORT'),
      make('span', 'coords', row.lat.toFixed(4) + '° N  /  ' + Math.abs(row.lon).toFixed(4) + '° W'));
    const addr = external(row.address + (row.demo ? ', Greensboro, NC' : ''), urls.maps, 'pin');
    addr.classList.add('address');
    addr.append(icon('out'));
    const actions = make('div', 'actions');
    actions.append(external('Google Maps', urls.maps, 'pin'), external('Street View', urls.street, 'street'),
      external('Satellite', urls.satellite, 'layers'));
    if (embedded) {
      const fly = make('button', 'fly', 'Locate on globe');
      fly.onclick = () => root.host.dispatchEvent(new CustomEvent('locate', { detail: { lat: row.lat, lon: row.lon } }));
      actions.append(fly);
    }
    detail.append(heading, make('h2', '', row.title), addr, make('p', 'summary', row.description),
      actions, make('small', 'hint', 'Street View shows nearby archived imagery where available.'));
  }

  function select(row, fromPin = false) {
    current = row;
    for (const b of list.querySelectorAll('.record')) {
      b.setAttribute('aria-pressed', String(Number(b.dataset.id) === row?.id));
    }
    details(row);
    const selected = list.querySelector('[aria-pressed=true]');
    if (mobile.matches || embedded) {
      if (selected) selected.after(detail);
      else $('list').after(detail);
      if (fromPin && selected) selected.scrollIntoView({ block: 'start' });
    } else {
      $('map').after(detail);
      if (fromPin) selected?.scrollIntoView({ block: 'nearest' });
    }
    drawMap();
  }

  function render(keep = false) {
    const query = $('query').value.trim();
    const lookup = $('lookup-link');
    lookup.hidden = !query;
    if (query) lookup.href = mapsSearch(query);
    else lookup.removeAttribute('href');
    visible = filterRows(rows, query, demo ? $('filter').value : '');
    $('count').textContent = visible.length + (demo ? ' simulated' : ' mapped') + (visible.length === 1 ? ' result' : ' results');
    list.replaceChildren();
    for (const row of visible) {
      const b = make('button', 'record');
      b.dataset.id = row.id;
      b.dataset.status = row.status;
      const copy = make('span', 'copy');
      const meta = make('span', 'line');
      meta.append(make('span', 'status', (demo ? 'Demo · ' : '') + row.status), make('span', 'time', row.time));
      copy.append(meta, make('strong', '', row.title), make('span', 'street', row.address + ' · ' + row.place));
      b.append(make('span', 'num', String(row.id).padStart(2, '0')), copy);
      b.onclick = () => {
        focusMap = true;
        zoom = 16;
        select(row);
        if (mobile.matches || embedded) b.scrollIntoView({ block: 'start' });
      };
      list.append(b);
    }
    if (!visible.length) {
      if (query || (demo && $('filter').value)) {
        const clear = make('button', 'reset', 'Clear filters');
        clear.onclick = () => {
          $('query').value = '';
          $('filter').value = '';
          render();
        };
        list.append(make('p', 'empty', 'No matching incidents.'), clear);
      } else if (!demo && !lastPayload) {
        list.append(external('Check DriveNC ↗', 'https://drivenc.gov/', 'out'));
      } else list.append(make('p', 'empty', 'No current road incidents with usable map locations in this feed.'));
    }
    const retained = keep && current && visible.find(r => r.lat === current.lat && r.lon === current.lon && r.title === current.title);
    if (!retained) { focusMap = false; zoom = undefined; }
    select(retained || visible[0]);
  }

  let generation = 0;
  const map = $('map');
  const tiles = $('tiles');
  function drawMap() {
    const version = ++generation;
    if (embedded || !map.clientWidth || !map.clientHeight) return;
    const w = map.clientWidth, h = map.clientHeight;
    const targets = focusMap && current ? [current] : visible;
    const center = targets.length ? targets : [{ lat: 36.073, lon: -79.791 }];
    const bounds = z => {
      const pts = center.map(row => project(row, z));
      const x = pts.map(p => p[0]), y = pts.map(p => p[1]);
      return [Math.min(...x), Math.max(...x), Math.min(...y), Math.max(...y)];
    };
    let z = zoom ?? (center.length > 1 ? 17 : 15);
    let [l, r, t, b] = bounds(z);
    while (zoom == null && z > 8 && (r - l > w - 114 || b - t > h - 114)) {
      [l, r, t, b] = bounds(--z);
    }
    const left = Math.round((l + r - w) / 2), top = Math.round((t + b - h) / 2);
    $('map-label').textContent = demo ? 'DEMO  /  GREENSBORO' : 'ROADS  /  GUILFORD';
    $('map-state').textContent = 'Location grid';
    $('plus').disabled = z >= 18;
    $('minus').disabled = z <= 8;
    $('plus').onclick = () => { focusMap = true; zoom = Math.min(z + 1, 18); drawMap(); };
    $('minus').onclick = () => { zoom = Math.max(z - 1, 8); drawMap(); };
    $('fit').onclick = () => { zoom = undefined; focusMap = false; drawMap(); };
    $('pins').replaceChildren();
    for (const row of visible) {
      const [x, y] = project(row, z);
      if (x < left || x > left + w || y < top || y > top + h) continue;
      const btn = make('button', 'marker', String(row.id).padStart(2, '0'));
      btn.setAttribute('aria-label', (demo ? 'Simulated ' : '') + row.title + ' at ' + row.address);
      btn.setAttribute('aria-pressed', String(row === current));
      btn.style.left = x - left + 'px';
      btn.style.top = y - top + 'px';
      btn.title = row.address;
      btn.onclick = () => {
        select(row, true);
        if (!mobile.matches) $('pins').querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
      };
      $('pins').append(btn);
    }
    if (!web) return;
    const key = [z, left, top, w, h].join('/');
    if (tiles.dataset.key === key && tiles.classList.contains('ready')) {
      $('map-state').textContent = 'Street map';
      return;
    }
    tiles.dataset.key = key;
    tiles.classList.remove('ready');
    $('credit').hidden = true;
    tiles.replaceChildren();
    const pending = [];
    for (let x = Math.floor(left / 256); x * 256 < left + w; x++) {
      for (let y = Math.floor(top / 256); y * 256 < top + h; y++) {
        const image = new Image(256, 256);
        image.alt = '';
        image.style.left = x * 256 - left + 'px';
        image.style.top = y * 256 - top + 'px';
        image.src = 'https://tile.openstreetmap.org/' + z + '/' + x + '/' + y + '.png';
        tiles.append(image);
        pending.push(image.decode());
      }
    }
    Promise.all(pending).then(() => {
      if (version !== generation) return;
      $('credit').hidden = false;
      tiles.classList.add('ready');
      $('map-state').textContent = 'Street map';
    }).catch(() => {
      if (version === generation) $('map-state').textContent = 'Street tiles unavailable · location grid';
    });
  }

  function showTraffic() {
    const result = trafficRows(lastPayload);
    rows = result.rows;
    const stamp = new Date(result.stamp).toLocaleString('en-US', {
      timeZone: 'America/New_York', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit',
    });
    $('notice').textContent = (failed || result.delayed ? 'Stale or partial · ' : '') + 'NCDOT · fetched ' + stamp + ' ET. Road reports only.';
    render(true);
  }
  async function loadTraffic() {
    if (demo || request || !web) return;
    const controller = new AbortController();
    request = controller;
    const timer = setTimeout(() => controller.abort(), 20000);
    $('reload').disabled = true;
    if (!lastPayload) $('notice').textContent = 'Checking NCDOT road reports…';
    try {
      const res = await fetch('/api/guilford/traffic', { signal: controller.signal, cache: 'no-store' });
      if (!res.ok) throw Error();
      const data = await res.json();
      if (request !== controller || demo) return;
      trafficRows(data);
      lastPayload = data;
      failed = false;
      showTraffic();
    } catch {
      if (request !== controller || demo) return;
      failed = true;
      if (lastPayload) showTraffic();
      else $('notice').textContent = 'Road feed unavailable. Retry or check DriveNC.';
    } finally {
      clearTimeout(timer);
      if (request === controller) {
        request = undefined;
        $('reload').disabled = false;
      }
    }
  }
  function switchTo(isDemo) {
    if (isDemo === demo) return;
    request?.abort();
    request = undefined;
    demo = isDemo;
    $('query').value = '';
    $('filter').value = '';
    $('demo').setAttribute('aria-pressed', String(demo));
    $('roads').setAttribute('aria-pressed', String(!demo));
    $('filter').hidden = !demo;
    $('reload').hidden = demo || !web;
    $('reload').disabled = false;
    rows = demo ? samples : [];
    $('notice').textContent = demo ? 'Simulated calls only. No live police feed.' :
      web ? 'Checking NCDOT road reports…' : 'Open DriveNC for current road reports in this portable version.';
    render();
    if (!demo) {
      if (lastPayload) showTraffic();
      loadTraffic();
    }
  }
  $('demo').onclick = () => switchTo(true);
  $('roads').onclick = () => switchTo(false);
  $('reload').onclick = loadTraffic;
  $('sources').onclick = () => $('directory').showModal();
  root.querySelector('.shell').addEventListener('keydown', e => {
    if (e.key === 'Escape' && ($('directory').open || e.target === $('query'))) e.stopPropagation();
  });
  root.querySelector('.x').onclick = () => $('directory').close();
  $('query').oninput = () => render();
  $('lookup').onsubmit = e => {
    e.preventDefault();
    if (!$('lookup-link').hidden) $('lookup-link').click();
  };
  $('filter').onchange = () => render();
  const tick = () => { $('clock').textContent = localTime(Date.now()) + ' ET'; };
  tick();
  const clock = setInterval(tick, 15000);
  const poll = setInterval(() => {
    if (!demo && !document.hidden && root.host.offsetWidth) loadTraffic();
  }, 120000);
  const resume = () => { if (!document.hidden && !demo && root.host.offsetWidth) loadTraffic(); };
  const resize = () => select(current);
  document.addEventListener('visibilitychange', resume);
  mobile.addEventListener('change', resize);
  const observer = new ResizeObserver(() => drawMap());
  observer.observe(map);
  render();
  return () => {
    clearInterval(poll);
    clearInterval(clock);
    request?.abort();
    request = undefined;
    observer.disconnect();
    document.removeEventListener('visibilitychange', resume);
    mobile.removeEventListener('change', resize);
  };
}
