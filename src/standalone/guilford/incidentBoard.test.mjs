import assert from 'node:assert/strict';
import test from 'node:test';
import {
  samples, links, filterRows, mapsSearch, trafficRows, project,
} from '../../../public/police-assets/data.js';

test('simulations are explicit and support multi-word search and status', () => {
  assert.ok(samples.every(r => r.demo === true));
  assert.equal(filterRows(samples, 'ST Washington', '').length, 2);
  assert.equal(filterRows(samples, 'washington', 'Reported')[0].place, 'Galyon Depot');
  assert.equal(filterRows(samples, 'nonexistent', '').length, 0);
});
test('map input stays one parameter and includes local context exactly once', () => {
  const url = new URL(mapsSearch('Elm & Market #3'));
  assert.equal(url.origin, 'https://www.google.com');
  assert.equal(url.searchParams.get('query'), 'Elm & Market #3, Greensboro, NC');
  assert.equal(url.searchParams.size, 2);
  assert.equal(mapsSearch(' '), null);
  assert.equal(new URL(mapsSearch('36.07,-79.79')).searchParams.get('query'), '36.07,-79.79');
  assert.equal(new URL(mapsSearch('Greensboro, NC')).searchParams.get('query'), 'Greensboro, NC');
});
test('Street View and satellite use latitude first for each sample', () => {
  for (const row of samples) {
    const u = links(row);
    const coords = [row.lat, row.lon].join(',');
    assert.equal(new URL(u.street).searchParams.get('viewpoint'), coords);
    assert.equal(new URL(u.satellite).searchParams.get('center'), coords);
    assert.equal(new URL(u.satellite).searchParams.get('basemap'), 'satellite');
    assert.equal(new URL(u.maps).searchParams.get('query'), row.address + ', Greensboro, NC');
  }
});
test('malformed, past, future and off-map traffic cannot become current pins', () => {
  const at = Date.now();
  const point = (start, end, coordinates = [-79.79, 36.07]) => ({
    properties: { StartDateTime: start, EndDateTime: end, Road: 'Elm St' },
    geometry: { type: 'Point', coordinates },
  });
  const payload = {
    retrievedAt: new Date(at).toISOString(), status: 'ready',
    data: { features: [null, point(at, null), point(at+1, null), point(null, at-1),
      point(null, null, [36, -79]), point(null, null, [null, null])] },
  };
  const { rows, delayed } = trafficRows(payload, at);
  assert.equal(delayed, false);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].status, 'NCDOT');
  assert.equal(new URL(links(rows[0]).maps).searchParams.get('query'), '36.07,-79.79');
  assert.equal(trafficRows(payload, at+250000).delayed, true);
  assert.equal(trafficRows({ ...payload, status: 'stale' }, at).delayed, true);
  assert.throws(() => trafficRows({ status: 'unavailable' }));
});
test('map places north above south and west left of east', () => {
  const [x, y] = project(samples[0], 16);
  const [east, south] = project(samples[1], 16);
  assert.ok(east > x && south > y);
});
