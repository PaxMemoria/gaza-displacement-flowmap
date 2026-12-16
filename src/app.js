/* Gaza displacement flow map: one phase at a time, data from data/data.csv.
   English by default; ?lang=ar shows the Arabic version.
   ?phase=1..6 sets the opening phase, ?embed=1 is for use inside an article,
   and ?places=1 marks the places in data/places.geojson. */

var PARAMS = new URLSearchParams(location.search);
var LANG = PARAMS.get('lang') === 'ar' ? 'ar' : 'en';
var EMBED = PARAMS.get('embed') === '1';
var SHOW_PLACES = PARAMS.get('places') === '1';
var START_PHASE = /^[1-6]$/.test(PARAMS.get('phase') || '') ? Number(PARAMS.get('phase')) : 1;

// Small screens and embeds get one small phase menu and a closed key, so the panels do not hide the map
var COMPACT = EMBED || window.innerWidth < 700;

var T = {
  en: {
    title: 'Displacement movements inside the Gaza Strip',
    pageTitle: 'Gaza Displacement Map',
    phase: 'Phase',
    note: function (total, flows) { return fmt(total) + ' reported displacements along ' + fmt(flows) + ' recorded routes.'; },
    hint: 'Click a point to show only its routes. Click the map or press Esc to show all.',
    hintShort: 'Tap a point to show only its routes. Tap the map to show all.',
    from: 'From', to: 'To', count: 'Reported displacements', households: 'households', date: 'Date',
    routes: 'Routes', dates: 'Dates', mainDest: 'Main destinations', mainOrig: 'Main origins', more: 'more',
    approx: 'Place unknown or only a broad area (North / South)',
    unknown: 'Unknown',
    origin: 'Place of origin', destination: 'Destination',
    perRoute: 'Reported displacements per route:',
    breaks: ['500 or fewer', '501 – 5,000', '5,001 – 50,000', 'More than 50,000'],
    coordLine: 'Yellow line (coordination line, 12 March 2026)',
    yellowArea: 'Yellow line area (ongoing military presence)',
    zones: 'Militarized zones and areas under displacement orders',
    source: 'Source: IOM Needs and Population Monitoring (NPM), Occupied Palestinian Territory; data published on ArcGIS Online.',
    northSouth: function (share) { return 'About ' + share + '% went from north to south.'; },
    southNorth: function (share) { return 'About ' + share + '% went from south to north.'; },
    phaseNotes: { 6: 'This phase comes from a separate IOM map, and there is no data for 15 February to 4 June 2026. Its total cannot be compared with the earlier phases.' },
    counts: 'The figures count movements, so the same person can appear more than once. North means the Gaza and North Gaza governorates.',
    key: 'Key and notes', choosePhase: 'Choose a phase', openFull: 'Open the full map',
    places: 'Places in the story (approximate)',
    months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  },
  ar: {
    title: 'حركة النزوح داخل قطاع غزة',
    pageTitle: 'خريطة النزوح في غزة',
    phase: 'المرحلة',
    note: function (total, flows) { return fmt(total) + ' حالة نزوح مُبلَّغ عنها، في ' + fmt(flows) + ' مسارًا مرصودًا.'; },
    hint: 'اضغط على نقطة لإظهار مساراتها فقط. اضغط على الخريطة أو مفتاح Esc لإظهار الكل.',
    hintShort: 'اضغط على نقطة لإظهار مساراتها فقط. اضغط على الخريطة لإظهار الكل.',
    from: 'من', to: 'إلى', count: 'حالات النزوح المُبلَّغ عنها', households: 'أسر', date: 'التاريخ',
    routes: 'المسارات', dates: 'الفترة', mainDest: 'أبرز الوجهات', mainOrig: 'أبرز أماكن النزوح', more: 'أخرى',
    approx: 'مكان غير معروف أو منطقة عامة فقط (الشمال / الجنوب)',
    unknown: 'غير معروف',
    origin: 'مكان النزوح', destination: 'وجهة النزوح',
    perRoute: 'عدد حالات النزوح في كل مسار:',
    breaks: ['500 أو أقل', '501 – 5,000', '5,001 – 50,000', 'أكثر من 50,000'],
    coordLine: 'الخط الأصفر (خط التنسيق، 12 مارس 2026)',
    yellowArea: 'منطقة الخط الأصفر (وجود عسكري مستمر)',
    zones: 'مناطق عسكرية وتحت أوامر إخلاء',
    source: 'المصدر: برنامج رصد الاحتياجات والسكان (NPM) التابع للمنظمة الدولية للهجرة في الأرض الفلسطينية المحتلة، منشورة على ArcGIS Online.',
    northSouth: function (share) { return 'اتجهت قرابة ' + share + '% من الحركة من الشمال إلى الجنوب.'; },
    southNorth: function (share) { return 'اتجهت قرابة ' + share + '% من الحركة من الجنوب إلى الشمال.'; },
    phaseNotes: { 6: 'بيانات هذه المرحلة من خريطة منفصلة للمنظمة الدولية للهجرة، ولا توجد بيانات من 15 فبراير إلى 4 يونيو 2026. لذلك لا يمكن مقارنة مجموعها بالمراحل السابقة.' },
    counts: 'تحصي الأرقام الحركات وليس الأشخاص، لذلك قد يُحتسب الشخص الواحد أكثر من مرة. ويعني الشمال هنا محافظتي غزة وشمال غزة.',
    key: 'المفتاح والملاحظات', choosePhase: 'اختر المرحلة', openFull: 'افتح الخريطة الكاملة',
    places: 'أماكن وردت في القصة (مواقع تقريبية)',
    months: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر']
  }
}[LANG];

document.documentElement.lang = LANG;
document.documentElement.style.setProperty('--dir', LANG === 'ar' ? 'rtl' : 'ltr');
document.documentElement.classList.toggle('compact', COMPACT);
document.documentElement.classList.toggle('with-places', SHOW_PLACES);
document.title = T.pageTitle;

var PHASE_COUNT = 6;

// The yellow line and militarized-zone layers date from 2026, so they are shown only with this phase
var PHASE_2026 = 6;

var BREAKS = [
  { min: 0, max: 500, color: '#ffb81c', shadow: '#fee8c8', width: 1 },
  { min: 501, max: 5000, color: '#ff671f', shadow: '#fdbb84', width: 2 },
  { min: 5001, max: 50000, color: '#d22630', shadow: '#e34a33', width: 4 },
  { min: 50001, max: 10000000, color: '#7a0019', shadow: '#d22630', width: 7 }
];

// In an article, the wheel and a one-finger swipe must scroll the page, not the map
var map = L.map('map', COMPACT ? {
  zoomControl: false,
  zoomSnap: 0.25,
  scrollWheelZoom: !EMBED,
  dragging: !(EMBED && (L.Browser.mobile || window.matchMedia('(pointer: coarse)').matches))
} : {});
if (COMPACT) L.control.zoom({ position: 'bottomleft' }).addTo(map);
if (L.Browser.mobile) {
  map.setView([31.42, 34.38], 10);
} else {
  map.setView([31.42, 34.38], 11);
}

L.esri.basemapLayer('Gray').addTo(map);

function fetchGeoJson(url, options) {
  return fetch(url)
    .then(function (r) { return r.json(); })
    .then(function (data) { return L.geoJSON(data, options); });
}

fetchGeoJson('./data/governorates.geojson', {
  style: { color: 'gray', weight: 1, dashArray: '2, 3', fill: false },
  onEachFeature: function (feature, layer) {
    layer.bindTooltip(feature.properties.Name, { permanent: true, direction: 'center', className: 'gov-label', opacity: 0.7 });
  }
}).then(function (l) { l.addTo(map); });

var layers2026 = L.layerGroup();
Promise.all([
  fetchGeoJson('./data/militarized_zones.geojson', { style: { color: '#8c2d04', weight: 0.5, fillColor: '#d94801', fillOpacity: 0.12 } }),
  fetchGeoJson('./data/yellow_line_area.geojson', { style: { color: '#e6b800', weight: 1, dashArray: '4, 3', fillColor: '#8c8c8c', fillOpacity: 0.18 } }),
  fetchGeoJson('./data/coordination_line.geojson', { style: { color: '#f2c200', weight: 3 } })
]).then(function (ls) {
  ls.forEach(function (l) { layers2026.addLayer(l); });
});

// Places named in the story: approximate positions, kept in their own file and hidden by default
var placesLayer = null;
var placesReady = Promise.resolve();
if (SHOW_PLACES) {
  map.createPane('places').style.zIndex = 620;
  map.getPane('places').style.pointerEvents = 'none';
  placesReady = fetchGeoJson('./data/places.geojson', {
    interactive: false,
    pointToLayer: function (feature, latlng) {
      var area = feature.properties.radius_m;
      var style = { pane: 'places', color: '#111', weight: 2, fillColor: '#fff', fillOpacity: area ? 0.15 : 1, dashArray: area ? '3, 3' : null };
      if (!area) return L.circleMarker(latlng, Object.assign({ radius: 5 }, style));
      // An area's label sits at the edge of its circle, so it needs its own invisible point there
      var degrees = area / (111320 * Math.cos(latlng.lat * Math.PI / 180));
      var edge = [latlng.lat, latlng.lng + (feature.properties.label === 'left' ? -degrees : degrees)];
      var group = L.featureGroup([L.circle(latlng, Object.assign({ radius: area }, style))]);
      group.labelPoint = L.circleMarker(edge, { pane: 'places', radius: 0, opacity: 0, fillOpacity: 0 }).addTo(group);
      return group;
    },
    onEachFeature: function (feature, layer) {
      var p = feature.properties;
      (layer.labelPoint || layer).bindTooltip(p['name_' + LANG], { permanent: true, direction: p.label, offset: [p.label === 'left' ? -6 : 6, 0], className: 'place-label', pane: 'places' });
    }
  }).then(function (l) { placesLayer = l.addTo(map); }).catch(function () { console.warn('data/places.geojson could not be loaded'); });
}

var allRows = [];
var flowLayer = null;
var greyLayer = null;
var POINT_STYLE = {
  origin: { radius: 4, weight: 1, color: '#fff', fillColor: 'rgb(255, 103, 31)', fillOpacity: 0.9, opacity: 1 },
  destination: { radius: 3, weight: 0.5, color: 'rgb(17, 142, 170)', fillColor: 'rgb(0, 51, 160)', fillOpacity: 0.8, opacity: 1 },
  grey: { radius: 3, weight: 0.5, color: '#999', fillColor: '#bbb', fillOpacity: 0.6, opacity: 0.6 },
  originApprox: { radius: 4, weight: 2, color: 'rgb(255, 103, 31)', fillColor: '#fff', fillOpacity: 1, opacity: 1 },
  destinationApprox: { radius: 4, weight: 2, color: 'rgb(0, 51, 160)', fillColor: '#fff', fillOpacity: 1, opacity: 1 }
};

// "Unknown", and the broad "North" / "South" points, are not real locations
function isApprox(name) {
  var n = String(name || '').toLowerCase();
  return n === 'unknown' || n === 'north' || n === 'south' || n.indexOf('north (') === 0 || n.indexOf('south (') === 0;
}

function pointStyle(p) {
  if (p.isOrigin) return isApprox(p.s_name) ? POINT_STYLE.originApprox : POINT_STYLE.origin;
  return isApprox(p.e_name) ? POINT_STYLE.destinationApprox : POINT_STYLE.destination;
}

// Totals per origin and per destination point, so a shared point's tooltip covers all its routes
var AGG = { s: {}, e: {} };
function buildAggregates(rows) {
  AGG = { s: {}, e: {} };
  rows.forEach(function (r) {
    [['s', r.s_id, place(r.e_name, r.e_gov)], ['e', r.e_id, place(r.s_name, r.s_gov)]].forEach(function (x) {
      var a = AGG[x[0]][x[1]] || (AGG[x[0]][x[1]] = { total: 0, routes: 0, other: {}, dmin: r.date, dmax: r.date });
      a.total += r.movements;
      a.routes += 1;
      a.other[x[2]] = (a.other[x[2]] || 0) + r.movements;
      if (r.date < a.dmin) a.dmin = r.date;
      if (r.date > a.dmax) a.dmax = r.date;
    });
  });
}

// The flow layer writes its own fields into feature properties, so each layer gets its own copies
function toFeatureCollection(rows) {
  return {
    type: 'FeatureCollection',
    features: rows.map(function (r) {
      return { type: 'Feature', geometry: { type: 'Point', coordinates: [r.s_lon, r.s_lat] }, properties: Object.assign({}, r) };
    })
  };
}

var FLOW_IDS = {
  originUniqueIdField: 's_id',
  originGeometry: { x: 's_lon', y: 's_lat' },
  destinationUniqueIdField: 'e_id',
  destinationGeometry: { x: 'e_lon', y: 'e_lat' }
};

// Clicking a point keeps only its routes in colour; every other route and point turns grey
function highlight(selected) {
  if (!selected.length || !flowLayer) return;
  var sIds = {}, eIds = {};
  selected.forEach(function (f) { sIds[f.properties.s_id] = true; eIds[f.properties.e_id] = true; });
  if (!map.hasLayer(greyLayer)) {
    greyLayer.addTo(map);
    greyLayer.bringToBack();
  }
  flowLayer.selectFeaturesForPathDisplay(selected, 'SELECTION_NEW');
  flowLayer.eachLayer(function (l) {
    var p = l.feature.properties;
    var on = p.isOrigin ? sIds[p.s_id] : eIds[p.e_id];
    l.setStyle(on ? pointStyle(p) : POINT_STYLE.grey);
    if (on) l.bringToFront();
  });
}

function resetHighlight() {
  if (!flowLayer || !greyLayer || !map.hasLayer(greyLayer)) return;
  map.removeLayer(greyLayer);
  flowLayer.selectAllFeaturesForPathDisplay();
  flowLayer.eachLayer(function (l) {
    l.setStyle(pointStyle(l.feature.properties));
  });
}

map.on('click', resetHighlight);
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') resetHighlight(); });

function fmt(n) { return Number(n).toLocaleString('en'); }

// '2025-01-27' -> '27 Jan 2025'
function fmtDate(iso) {
  var p = String(iso).split('-');
  return Number(p[2]) + ' ' + T.months[Number(p[1]) - 1] + ' ' + p[0];
}

// Phase labels come from the first and last dates in the data
function phaseLabel(phase) {
  var dates = allRows.filter(function (r) { return r.phase === phase; }).map(function (r) { return r.date; }).sort();
  if (!dates.length) return T.phase + ' ' + phase;
  return T.phase + ' ' + phase + ': ' + fmtDate(dates[0]) + ' – ' + fmtDate(dates[dates.length - 1]);
}

function place(name, gov) {
  if (!name || name === 'Unknown') return T.unknown;
  return gov && gov !== 'Unknown' && gov !== name ? name + ' (' + gov + ')' : name;
}

function bindTooltip(feature, layer) {
  var p = feature.properties;
  var from = '<b>' + T.from + ':</b> ' + place(p.s_name, p.s_gov);
  var to = '<b>' + T.to + ':</b> ' + place(p.e_name, p.e_gov);
  var a = p.isOrigin ? AGG.s[p.s_id] : AGG.e[p.e_id];
  var text;
  if (!a || a.routes === 1) {
    text = p.isOrigin ? from + '<br/>' + to : to + '<br/>' + from;
    text += '<br/><b>' + T.count + ':</b> ' + fmt(p.movements);
    if (p.households) text += ' (' + fmt(p.households) + ' ' + T.households + ')';
    text += '<br/><b>' + T.date + ':</b> ' + fmtDate(p.date);
  } else {
    var top = Object.keys(a.other).sort(function (x, y) { return a.other[y] - a.other[x]; });
    var list = top.slice(0, 3).map(function (k) { return k + ' (' + fmt(a.other[k]) + ')'; }).join('<br/>&nbsp;&nbsp;');
    if (top.length > 3) list += '<br/>&nbsp;&nbsp;+' + (top.length - 3) + ' ' + T.more;
    text = (p.isOrigin ? from : to) +
      '<br/><b>' + T.count + ':</b> ' + fmt(a.total) +
      '<br/><b>' + T.routes + ':</b> ' + fmt(a.routes) +
      '<br/><b>' + (p.isOrigin ? T.mainDest : T.mainOrig) + ':</b><br/>&nbsp;&nbsp;' + list +
      '<br/><b>' + T.dates + ':</b> ' + (a.dmin === a.dmax ? fmtDate(a.dmin) : fmtDate(a.dmin) + ' – ' + fmtDate(a.dmax));
  }
  layer.bindTooltip(text);
}

// IOM spells some governorates in more than one way; places that are unknown count towards neither side
function side(gov) {
  var g = String(gov || '').toLowerCase().replace(/-/g, ' ');
  if (g === 'north' || g === 'north gaza' || g === 'gaza') return 'north';
  if (g === 'south' || g === 'deir al balah' || g === 'khan younis' || g === 'rafah') return 'south';
  return '';
}

// Says which way most of a phase's movement went, when at least 80% of it went one way
function directionNote(rows, total) {
  var ns = 0, sn = 0;
  rows.forEach(function (r) {
    var from = side(r.s_gov), to = side(r.e_gov);
    if (from === 'north' && to === 'south') ns += r.movements;
    if (from === 'south' && to === 'north') sn += r.movements;
  });
  var share = Math.round(100 * Math.max(ns, sn) / total);
  if (!(share >= 80)) return '';
  return ns > sn ? T.northSouth(share) : T.southNorth(share);
}

function showPhase(phase) {
  if (flowLayer) {
    flowLayer.stopAnimation();
    map.removeLayer(flowLayer);
    flowLayer = null;
  }
  if (greyLayer) {
    map.removeLayer(greyLayer);
    greyLayer = null;
  }
  if (phase === PHASE_2026) {
    layers2026.addTo(map);
  } else {
    map.removeLayer(layers2026);
  }
  document.getElementById('legend-2026').style.display = phase === PHASE_2026 ? 'block' : 'none';

  var rows = allRows.filter(function (r) { return r.phase === phase; });
  var total = rows.reduce(function (a, r) { return a + r.movements; }, 0);
  buildAggregates(rows);

  // Grey copy of every route, shown underneath while a point is selected
  greyLayer = L.canvasFlowmapLayer(toFeatureCollection(rows), {
    originAndDestinationFieldIds: FLOW_IDS,
    style: function () { return { radius: 0, weight: 0, opacity: 0, fillOpacity: 0, interactive: false }; },
    canvasBezierStyle: {
      type: 'simple',
      symbol: { strokeStyle: 'rgba(140, 140, 140, 0.45)', lineWidth: 1, lineCap: 'round', shadowColor: 'rgba(0, 0, 0, 0)', shadowBlur: 0 }
    },
    pathDisplayMode: 'all',
    animationStarted: false
  });

  flowLayer = L.canvasFlowmapLayer(toFeatureCollection(rows), {
    originAndDestinationFieldIds: FLOW_IDS,
    style: function (f) { return pointStyle(f.properties); },
    canvasBezierStyle: {
      type: 'uniqueValue',
      field: 'style_key',
      uniqueValueInfos: [].concat.apply([], BREAKS.map(function (b, i) {
        var solid = { strokeStyle: b.color, lineWidth: b.width, lineCap: 'round', shadowColor: b.shadow, shadowBlur: 2.0 };
        var dashed = Object.assign({}, solid, { lineCap: 'butt', lineDash: [Math.max(4, b.width * 2), Math.max(3, b.width * 1.5)], shadowBlur: 0 });
        return [{ value: i + '', symbol: solid }, { value: i + '_a', symbol: dashed }];
      }))
    },
    pathDisplayMode: 'all',
    animationStarted: true,
    animationEasingFamily: 'Linear',
    animationEasingType: 'None',
    animationDuration: 2000,
    onEachFeature: bindTooltip
  }).addTo(map);

  flowLayer.on('click', function (e) {
    L.DomEvent.stopPropagation(e);
    highlight(e.sharedOriginFeatures.length ? e.sharedOriginFeatures : e.sharedDestinationFeatures);
  });

  document.querySelectorAll('.phases button').forEach(function (b) {
    b.classList.toggle('active', Number(b.dataset.phase) === phase);
  });
  var select = document.getElementById('phase-select');
  if (select) select.value = phase;
  document.getElementById('phase-note').textContent = T.note(total, rows.length);
  var extra = [directionNote(rows, total), T.phaseNotes[phase]].filter(Boolean).join(' ');
  document.querySelectorAll('.phase-extra').forEach(function (el) {
    el.textContent = extra;
    el.hidden = !extra;
  });
  var full = document.getElementById('open-full');
  if (full) {
    var q = new URLSearchParams({ phase: phase });
    if (LANG === 'ar') q.set('lang', 'ar');
    if (SHOW_PLACES) q.set('places', '1');
    full.href = './?' + q;
  }

  // Zoom to the phase's flows, keeping them clear of the title panel (right) and legend (left)
  var bounds = L.latLngBounds([]);
  rows.forEach(function (r) { bounds.extend([r.s_lat, r.s_lon]); bounds.extend([r.e_lat, r.e_lon]); });
  if (placesLayer) bounds.extend(placesLayer.getBounds());
  if (bounds.isValid()) {
    var wide = window.innerWidth > 900;
    if (COMPACT) {
      // The Strip runs from south-west to north-east, so the phase menu fits over the sea at the top left
      var menu = document.querySelector('.title').getBoundingClientRect();
      map.fitBounds(bounds, {
        paddingTopLeft: [12, window.innerWidth < 600 ? menu.bottom + 8 : 12],
        paddingBottomRight: [12, 24],
        maxZoom: 13,
        animate: false // an animated first zoom sometimes left small frames at the wrong zoom
      });
    } else {
      map.fitBounds(bounds, {
        paddingTopLeft: [wide ? 240 : 20, 20],
        paddingBottomRight: [wide ? 340 : 20, 20],
        maxZoom: 13
      });
    }
  }

}

// Title and phase selector (buttons are filled in once the data has loaded)
var title = L.control({ position: COMPACT ? 'topleft' : 'topright' });
title.onAdd = function () {
  var div = L.DomUtil.create('div', 'panel title');
  div.innerHTML =
    '<h1>' + T.title + '</h1>' +
    (COMPACT ? '<select id="phase-select" aria-label="' + T.choosePhase + '"></select>' : '<div class="phases" id="phases"></div>') +
    '<div class="phase-note" id="phase-note"></div>' +
    '<div class="phase-note phase-extra" hidden></div>' +
    (COMPACT ? '' : '<div class="phase-note hint">' + T.hint + '</div>');
  L.DomEvent.disableClickPropagation(div);
  L.DomEvent.disableScrollPropagation(div);
  div.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-phase]');
    if (b) showPhase(Number(b.dataset.phase));
  });
  div.addEventListener('change', function (e) {
    if (e.target.id === 'phase-select') showPhase(Number(e.target.value));
  });
  return div;
};
title.addTo(map);

// Legend
var legend = L.control({ position: COMPACT ? 'bottomright' : 'bottomleft' });
legend.onAdd = function () {
  var div = L.DomUtil.create('div', COMPACT ? 'legend' : 'panel legend');
  var breakRows = BREAKS.map(function (b, i) {
    return '<div class="row"><span class="bar" style="height:' + Math.max(b.width, 2) + 'px;background:' + b.color + '"></span><b>' + T.breaks[i] + '</b></div>';
  }).join('');
  var content =
    '<div class="row"><span class="dot" style="background:rgb(255,103,31)"></span><b>' + T.origin + '</b></div>' +
    '<div class="row"><span class="dot" style="background:rgb(0,51,160)"></span><b>' + T.destination + '</b></div>' +
    '<div style="margin-top:6px">' + T.perRoute + '</div>' +
    breakRows +
    '<div class="row" style="margin-top:4px"><span class="dot" style="background:#fff;border:2px solid rgb(255,103,31);width:10px;height:10px"></span>' +
    '<span class="bar" style="height:0;border-top:2px dashed #ff671f;width:30px"></span>' + T.approx + '</div>' +
    '<div id="legend-2026" style="display:none">' +
    '<div class="row" style="margin-top:6px"><span class="bar" style="height:3px;background:#f2c200"></span>' + T.coordLine + '</div>' +
    '<div class="row"><span class="swatch" style="background:rgba(140,140,140,0.3);border:1px dashed #e6b800"></span>' + T.yellowArea + '</div>' +
    '<div class="row"><span class="swatch" style="background:rgba(217,72,1,0.15);border:1px solid #8c2d04"></span>' + T.zones + '</div>' +
    '</div>' +
    (SHOW_PLACES ? '<div class="row" style="margin-top:4px"><span class="dot" style="background:#fff;border:2px solid #111;width:8px;height:8px"></span>' + T.places + '</div>' : '') +
    '<div class="source">' + T.counts + '</div>' +
    '<div class="source">' + T.source + '</div>';
  if (!COMPACT) {
    div.innerHTML = content;
    return div;
  }
  div.innerHTML =
    '<div class="panel key-panel" id="key-panel" hidden>' +
    '<div class="phase-note phase-extra short-only" hidden></div>' +
    content +
    '<div class="source">' + T.hintShort + '</div>' +
    (EMBED ? '<a class="open-full" id="open-full" target="_blank" rel="noopener">' + T.openFull + '</a>' : '') +
    '</div>' +
    '<button type="button" class="key-button" aria-expanded="false" aria-controls="key-panel">' + T.key + '</button>';
  var button = div.querySelector('.key-button');
  var panel = div.querySelector('.key-panel');
  button.addEventListener('click', function () {
    panel.hidden = !panel.hidden;
    button.setAttribute('aria-expanded', String(!panel.hidden));
  });
  L.DomEvent.disableClickPropagation(div);
  L.DomEvent.disableScrollPropagation(div);
  return div;
};
legend.addTo(map);

Papa.parse('./data/data.csv', {
  download: true,
  header: true,
  dynamicTyping: true,
  skipEmptyLines: true,
  complete: function (results) {
    allRows = results.data;
    allRows.forEach(function (r) {
      var i = 0;
      BREAKS.forEach(function (b, k) { if (r.movements >= b.min && r.movements <= b.max) i = k; });
      r.style_key = i + (isApprox(r.s_name) || isApprox(r.e_name) ? '_a' : '');
    });
    var items = '';
    for (var k = 1; k <= PHASE_COUNT; k++) {
      items += COMPACT ?
        '<option value="' + k + '">' + phaseLabel(k) + '</option>' :
        '<button type="button" data-phase="' + k + '">' + phaseLabel(k) + '</button>';
    }
    document.getElementById(COMPACT ? 'phase-select' : 'phases').innerHTML = items;
    placesReady.then(function () { showPhase(START_PHASE); });
  }
});
