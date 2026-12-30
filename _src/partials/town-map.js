// Shared by every page that shows the map (Projects, and the small map on Home and Reviews). See build.mjs.
// Town map. One pin per job, bunched around the town in a made-up pattern: never place a pin at a real address.
// Projects come from the cards on the Projects page: build.mjs fills SHOWN in. The second-to-last value in a TOWNS row is Jim's count of ALL jobs
// there over the years (null = not given yet, so only the projects on the site are pinned). A town with no projects and
// no count gets a quiet name and no pin.
// The last value is jobs that are booked but not started (0 = none). They get an outlined pin and are never
// counted as built, so do not include them in the all-jobs count.
// [name, x %, y %, label side: r right, l left, b below, e below against the left edge; all jobs, upcoming jobs]
const SHOWN = /*TOWN_PROJECTS*/[];
const TOWNS = [
  ['Lafayette', 66.1, 44.3, 'r', 27, 0], ['Louisville', 59.5, 49.5, 'l', 15, 0], ['Superior', 55.7, 57.4, 'l', 6, 3],
  ['Erie', 73.5, 33.0, 'r', 4, 0], ['Boulder', 41.9, 39.2, 'l', 14, 5], ['Broomfield', 69.1, 57.3, 'r', 6, 0],
  ['Gunbarrel', 54.0, 29.2, 'l', 9, 0], ['Westminster', 72.5, 70.0, 'l', 4, 0], ['Thornton', 87.8, 62.4, 'b', 5, 0],
  ['Denver', 81.6, 94.6, 'l', 1, 0], ['Nederland', 6.0, 49.7, 'e', null, 0], ['Niwot', 56.6, 22.6, 'l', null, 0],
  ['Longmont', 65.2, 9.6, 'r', null, 0], ['Firestone', 87.5, 11.8, 'b', null, 0], ['Frederick', 88.2, 20.6, 'b', null, 0],
  ['Dacono', 89.7, 30.4, 'b', null, 0], ['Northglenn', 82.0, 73.0, 'l', null, 0], ['Arvada', 63.2, 77.4, 'l', null, 0],
];
function townMap(comp) {
  const accent = comp.props.accent ?? '#2E3A8C';
  const st = { town: (comp.state && comp.state.town) || 'Lafayette' };
  const v = { fill: {}, pins: [], towns: [], quiet: [], hasMore: false, hasNext: false, hasLegend: false, mapTitle: 'Where we\'ve built', pinWord: 'project', town: st.town, townLine: '', list: [] };
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  TOWNS.forEach(([name, x, y, side, jobs, next]) => {
    const shown = SHOWN.filter((p) => p.town === name);
    const built = Math.max(jobs || 0, shown.length);
    const total = built + (next || 0);
    const on = st.town === name;
    v.fill[name.toLowerCase()] = on ? '#C9CEE6' : !total && side === 'e' ? 'none' : '#E6E1D8';
    if (!total && side === 'e') return; // out past the service area: only on the map while it has a job
    if (!total) { v.quiet.push({ name: name, style: 'left:' + x + '%;top:' + y + '%' }); return; }
    const pick = () => comp.setState({ town: name });
    const more = built > shown.length;
    if (more) v.hasMore = true;
    if (next) v.hasNext = true;
    const gap = Math.min(15, 58 / Math.sqrt(total));
    for (let i = 0; i < total; i++) {
      const r = gap * Math.sqrt(i), a = i * 2.39996;
      v.pins.push({ y: y * 9.59 + r * Math.sin(a) * 0.8 + 16, px: x * 10 + r * Math.cos(a), color: i < shown.length ? accent : i < built ? '#8F97C9' : '#FFFFFF', line: i < built ? '#FFFFFF' : accent, pick: pick });
    }
    const w = (gap * Math.sqrt(total - 1) + 17) / 10;
    const pos = side === 'r' ? 'left:' + (x + w).toFixed(1) + '%;top:' + y + '%;transform:translateY(-50%)'
      : side === 'l' ? 'right:' + (100 - x + w).toFixed(1) + '%;top:' + y + '%;transform:translateY(-50%)'
      : side === 'e' ? 'left:1%;top:' + (y + w * 0.8 + 1.5).toFixed(1) + '%'
      : 'left:' + x + '%;top:' + (y + w * 0.8 + 1).toFixed(1) + '%;transform:translateX(-50%)';
    v.towns.push({ name: name, count: total, on: on ? 'true' : 'false', pick: pick, style: pos, label: name + ', ' + plural(total, 'job') });
    if (on) {
      v.list = shown;
      const bits = [];
      if (more) bits.push(plural(built, 'job') + ' over the years');
      if (shown.length) bits.push(plural(shown.length, 'project') + (more ? ' shown here' : ''));
      if (next) bits.push(next + ' coming up');
      v.townLine = bits.join(', ');
    }
  });
  if (v.hasMore || v.hasNext) v.pinWord = 'job';
  if (v.hasNext) { v.pinWord = 'job: past, under way or coming up'; v.mapTitle = 'Where we\'ve built, and where we\'re headed next'; }
  v.hasLegend = v.hasMore || v.hasNext;
  v.pins.sort((a, b) => a.y - b.y);
  v.pins.forEach((p) => { p.at = 'translate(' + p.px.toFixed(1) + ' ' + p.y.toFixed(1) + ')'; });
  return v;
}
// Everything a page needs for the small map that opens full screen. The map itself is only worked out while it is open.
function townMapPopup(comp) {
  const open = !!(comp.state && comp.state.mapOpen);
  const close = () => {
    comp.setState({ mapOpen: false });
    document.documentElement.style.overflow = '';
    document.getElementById('tm-thumb').focus();
  };
  return Object.assign({
    mapOpen: open, closeMap: close,
    openMap: () => {
      comp.setState({ mapOpen: true });
      document.documentElement.style.overflow = 'hidden';
      setTimeout(() => { const d = document.getElementById('tm-full'); if (d) { d.scrollTop = 0; d.focus(); } }, 0);
    },
    mapKey: (e) => {
      if (e.key === 'Escape') { close(); return; }
      if (e.key !== 'Tab') return;
      const all = document.getElementById('tm-full').querySelectorAll('button, a[href]');
      const first = all[0], last = all[all.length - 1], at = document.activeElement;
      if (e.shiftKey && (at === first || at.id === 'tm-full')) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
    },
  }, open ? townMap(comp) : {});
}
