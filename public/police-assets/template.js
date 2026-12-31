export const template = `<link rel="stylesheet" href="/police-assets/board.css">
<div class="shell">
<svg style="display:none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <symbol id="pin" viewBox="0 0 24 24"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/></symbol>
  <symbol id="search" viewBox="0 0 24 24"><circle cx="10" cy="10" r="6.6"/><path d="m15 15 6 6"/></symbol>
  <symbol id="street" viewBox="0 0 24 24"><circle cx="12" cy="4" r="2.4"/><path d="M9 21v-6H7V9q5-3 10 0v6h-2v6M4 16q-7 5 3 6m13-6q7 5-3 6"/></symbol>
  <symbol id="layers" viewBox="0 0 24 24"><path d="m12 2 10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5"/></symbol>
  <symbol id="out" viewBox="0 0 24 24"><path d="M6 18 18 6M7 6h11v11"/></symbol>
  <symbol id="signal" viewBox="0 0 24 24"><circle cx="12" cy="12" r="2"/><path d="M8 7q-5 5 0 10m8-10q5 5 0 10M5 4q-8 8 0 16M19 4q8 8 0 16"/></symbol>
</svg>
<header>
  <div class="brand">
    <svg class="logo" viewBox="0 0 42 42" aria-hidden="true"><circle cx="21" cy="21" r="18"/><circle cx="21" cy="21" r="12" stroke-dasharray="10 3"/><path d="M2 21h6m26 0h6M21 2v6m0 26v6"/><path fill="currentColor" d="M21 11l7 17-7-4-7 4Z"/></svg>
    <div>Greensboro <span>from the Sky</span><small>GUILFORD COUNTY &nbsp; / &nbsp; NORTH CAROLINA</small></div>
  </div>
  <a id="expand" href="/police.html" target="_blank" rel="noopener">Full map ↗</a>
  <time id="clock"></time>
  <button id="sources"><svg><use href="#signal"/></svg>Sources</button>
</header>
<main>
  <section class="feed" aria-label="Incident list">
    <div class="intro">
      <h1>Police &amp; Crime</h1>
      <div class="switch">
        <button id="demo" aria-pressed="true">Police demo</button>
        <button id="roads" aria-pressed="false">Road incidents</button>
      </div>
      <p class="notice" id="notice">Simulated calls only. No live police feed.</p>
      <form id="lookup" autocomplete="off">
        <div class="field"><svg><use href="#search"/></svg>
          <input id="query" type="search" maxlength="160" aria-label="Filter incidents or enter a Greensboro address" placeholder="Street, address or incident type">
        </div>
        <a id="lookup-link" hidden target="_blank" rel="noopener noreferrer">Search Google Maps ↗</a>
      </form>
      <div class="tools">
        <span id="count" role="status"></span>
        <select id="filter" aria-label="Filter calls by status">
          <option value="">All statuses</option>
          <option>Reported</option><option>On scene</option><option>Cleared</option>
        </select>
        <button id="reload" hidden>Refresh</button>
      </div>
    </div>
    <div id="list"></div>
    <div class="bottom"><a href="https://radiogreensboro.com/" target="_blank" rel="noopener noreferrer"><svg><use href="#signal"/></svg> Radio Greensboro ↗</a> <span>Emergency? Call 911</span></div>
  </section>
  <section class="scene" aria-label="Incident location">
    <div id="map" role="group" aria-label="Map of incident locations">
      <div id="tiles"></div>
      <div id="rings"></div>
      <div id="pins"></div>
      <div class="map-caption"><span id="map-label"></span><small id="map-state"></small></div>
      <div class="controls">
        <button id="plus" aria-label="Zoom in">+</button>
        <button id="minus" aria-label="Zoom out">−</button>
        <button id="fit" aria-label="Fit all results" title="Fit all results">⌖</button>
      </div>
      <a id="credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener" hidden>© OpenStreetMap contributors</a>
    </div>
    <article id="detail" aria-label="Selected location"></article>
  </section>
</main>
<dialog id="directory" aria-labelledby="dir-title">
  <button class="x" aria-label="Close sources" autofocus>×</button>
  <h2 id="dir-title">Local sources</h2>
  <p>Use these sites to check a report. Police calls here are fictional examples. A dispatch alone does not establish that a crime occurred.</p>
  <a href="https://radiogreensboro.com/" target="_blank" rel="noopener noreferrer">Radio Greensboro ↗<small>Independent scanner and incident board. Audio, locations and automated transcripts can be wrong.</small></a>
  <a href="https://www.greensboro-nc.gov/departments/police/crime-data/crime-mapping" target="_blank" rel="noopener noreferrer">Greensboro Police crime map ↗<small>Published reports and neighborhood alerts.</small></a>
  <a href="https://www.greensboro-nc.gov/departments/police/i-want-to/get-emergency-alerts-geani" target="_blank" rel="noopener noreferrer">Guilford emergency alerts ↗<small>Sign up for official public safety messages through GEANI.</small></a>
  <a href="https://drivenc.gov/" target="_blank" rel="noopener noreferrer">DriveNC ↗<small>NCDOT road conditions and traffic cameras. Road incidents may be delayed and do not imply criminal activity.</small></a>
  <p>To look up a location, enter a street or intersection in the search field and choose Google Maps. The text stays on your device until you open the link. Street View shows earlier imagery where available.</p>
  <p>For an emergency, call 911.</p>
</dialog>
</div>`;
