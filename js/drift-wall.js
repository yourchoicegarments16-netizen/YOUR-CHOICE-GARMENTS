/* Perspective drift wall of client photos (port of React Bits DriftWall).
   Markup: <div class="dw" data-dw aria-label="..."><div class="dw-plane"></div></div>
   Every tile links to its programme card on /portfolio. */
(function () {
  'use strict';

  /* photo, programme name, portfolio anchor */
  var ITEMS = [
    ['assets/portfolio/wall/aidni-01.webp', 'AIDNI Express Line', 'aidni-express-line'],
    ['assets/portfolio/wall/aidni-03.webp', 'AIDNI Express Line', 'aidni-express-line'],
    ['assets/portfolio/wall/custom-sports-kcircle-01.webp', 'Custom Sports Jerseys', 'custom-sports-jerseys'],
    ['assets/portfolio/wall/custom-sports-kcircle-02.webp', 'Custom Sports Jerseys', 'custom-sports-jerseys'],
    ['assets/portfolio/wall/danke-dieu-05.webp', 'Danke Dieu', 'danke-dieu'],
    ['assets/portfolio/wall/danke-dieu-06.webp', 'Danke Dieu', 'danke-dieu'],
    ['assets/portfolio/wall/danke-dieu-07.webp', 'Danke Dieu', 'danke-dieu'],
    ['assets/portfolio/wall/engarde-fencing-02.webp', 'En Garde Fencing Academy', 'en-garde-fencing'],
    ['assets/portfolio/wall/engarde-fencing-03.webp', 'En Garde Fencing Academy', 'en-garde-fencing'],
    ['assets/portfolio/wall/five-star-solutions-01.webp', 'Five Star Solutions', 'five-star-solutions'],
    ['assets/portfolio/wall/five-star-solutions-02.webp', 'Five Star Solutions', 'five-star-solutions'],
    ['assets/portfolio/wall/five-star-solutions-03.webp', 'Five Star Solutions', 'five-star-solutions'],
    ['assets/portfolio/wall/five-star-solutions-04.webp', 'Five Star Solutions', 'five-star-solutions'],
    ['assets/portfolio/wall/hanon-systems-01.webp', 'Hanon Systems', 'hanon-corporate'],
    ['assets/portfolio/wall/hunts-world-02.webp', 'Hunts World', 'hunts-world'],
    ['assets/portfolio/wall/hunts-world-03.webp', 'Hunts World', 'hunts-world'],
    ['assets/portfolio/wall/kraftcare-01.webp', 'Kraftcare Car Wash', 'kraftcare-car-wash'],
    ['assets/portfolio/wall/kraftcare-02.webp', 'Kraftcare Car Wash', 'kraftcare-car-wash'],
    ['assets/portfolio/wall/moon-bowl-01.webp', 'Moon Bowl Restaurant', 'moon-bowl'],
    ['assets/portfolio/wall/moon-bowl-03.webp', 'Moon Bowl Restaurant', 'moon-bowl'],
    ['assets/portfolio/wall/pattarai-pixels-02.webp', 'The Wedding Pattarai', 'the-wedding-pattarai'],
    ['assets/portfolio/wall/pattarai-pixels-03.webp', 'The Wedding Pattarai', 'the-wedding-pattarai'],
    ['assets/portfolio/wall/quirky-crew-01.webp', 'QuirkyCrew', 'quirkycrew'],
    ['assets/portfolio/wall/sharon-tea-01.webp', 'Sharon Tea', 'sharon-tea'],
    ['assets/portfolio/wall/sharon-tea-02.webp', 'Sharon Tea', 'sharon-tea'],
    ['assets/portfolio/wall/sharon-tea-04.webp', 'Sharon Tea', 'sharon-tea'],
    ['assets/portfolio/wall/sigma-01.webp', 'SIGMA', 'sigma'],
    ['assets/portfolio/wall/sigma-02.webp', 'SIGMA', 'sigma'],
    ['assets/portfolio/wall/sigma-03.webp', 'SIGMA', 'sigma'],
    ['assets/portfolio/wall/sigma-04.webp', 'SIGMA', 'sigma'],
    ['assets/portfolio/wall/tata-motors-01.webp', 'Tata Group', 'tata-group'],
    ['assets/portfolio/wall/visteon-01.webp', 'Visteon', 'visteon'],
    ['assets/portfolio/wall/visteon-02.webp', 'Visteon', 'visteon']
  ];

  function tile(item, col, dup) {
    return '<a class="dw-tile" data-col="' + col + '" href="portfolio#' + item[2] + '"' +
      (dup ? ' tabindex="-1" aria-hidden="true"' : '') + '>' +
      '<span class="dw-inner"><img src="' + item[0] + '" alt="' +
      (dup ? '' : item[1] + ' uniform made in Tiruppur by Your Choice Garments') +
      '"' + (dup ? '' : ' title="' + item[1] + ' garment programme — Tiruppur"') +
      ' loading="eager" decoding="async" draggable="false">' +
      '<span class="dw-shade"></span></span></a>';
  }

  function init(wall) {
    var plane = wall.querySelector('.dw-plane');
    if (!plane) return;

    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var TILT = 16, TURN = -14, DEPTH = 120, SPEED = 42, VARIANCE = 0.45, PARALLAX = 0.6;

    var cs = getComputedStyle(wall);
    var tileW = parseFloat(cs.getPropertyValue('--dw-tile-w')) || 200;
    var tileH = parseFloat(cs.getPropertyValue('--dw-tile-h')) || 132;
    var gap = parseFloat(cs.getPropertyValue('--dw-gap')) || 18;
    var unit = tileH + gap;

    /* decode every photo before the first frame, so tiles never pop in mid-drift */
    var seen = {}, pending = [];
    ITEMS.forEach(function (it) {
      if (seen[it[0]]) return;
      seen[it[0]] = 1;
      var im = new Image();
      im.src = it[0];
      pending.push(new Promise(function (res) { im.onload = im.onerror = res; }));
    });

    var wallH = wall.getBoundingClientRect().height || 320;
    var count = Math.max(3, Math.min(6, Math.round(window.innerWidth / ((tileW + gap) * 1.35))));
    var tracks = [], offsets = [], velocities = [], base = [], copyH = [];

    function columnFactor(i) {
      var pseudo = ((i * 0.6180339887 + 0.35) % 1) * 2 - 1;
      return 1 + VARIANCE * pseudo;
    }

    function build() {
      for (var c = 0; c < count; c++) {
        var items = [];
        for (var k = c; k < ITEMS.length; k += count) items.push(ITEMS[k]);

        var col = document.createElement('div');
        col.className = 'dw-col';
        var track = document.createElement('div');
        track.className = 'dw-track';

        var copies = Math.max(2, Math.ceil((wallH * 1.6) / (items.length * unit)) + 1);
        var htmlFirst = '';
        for (var i = 0; i < items.length; i++) htmlFirst += tile(items[i], c, false);
        var htmlDup = '';
        for (var d = 0; d < items.length; d++) htmlDup += tile(items[d], c, true);
        var html = htmlFirst;
        for (var r = 1; r < copies; r++) html += htmlDup;

        track.innerHTML = html;
        col.appendChild(track);
        plane.appendChild(col);

        tracks.push(track);
        copyH.push(items.length * unit);
        offsets.push(items.length * unit * ((c * 0.37) % 1));
        velocities.push(0);
        base.push(SPEED * columnFactor(c) * (c % 2 ? -1 : 1));
        track.style.transform = 'translate3d(0,' + (-offsets[c]) + 'px,0)';
      }

      place(0, 0);
      requestAnimationFrame(frame);
    }

    function place(px, py) {
      plane.style.transform = 'translate(-50%,-50%) scale(1.18) rotateX(' + (TILT + py) +
        'deg) rotateY(' + (TURN + px) + 'deg) translateZ(' + (-DEPTH) + 'px)';
    }

    var ptr = { x: 0, y: 0 }, damped = { x: 0, y: 0 };
    var hovered = -1, active = null;

    wall.addEventListener('pointermove', function (e) {
      var r = wall.getBoundingClientRect();
      if (!reduce) {
        ptr.x = (e.clientX - r.left) / r.width - 0.5;
        ptr.y = (e.clientY - r.top) / r.height - 0.5;
      }
      var t = e.target.closest ? e.target.closest('.dw-tile') : null;
      if (t === active) return;
      if (active) active.classList.remove('is-active');
      active = t;
      if (t) {
        t.classList.add('is-active');
        hovered = Number(t.dataset.col);
      } else {
        hovered = -1;
      }
    });
    wall.addEventListener('pointerleave', function () {
      if (active) active.classList.remove('is-active');
      active = null;
      hovered = -1;
      ptr.x = 0;
      ptr.y = 0;
    });

    var last = null;
    function frame(ts) {
      if (last === null) last = ts;
      var dt = Math.min(0.05, Math.max(0, (ts - last) / 1000));
      last = ts;

      var maxTilt = PARALLAX * 8;
      var damp = 1 - Math.exp(-dt / 0.12);
      damped.x += (ptr.x * maxTilt - damped.x) * damp;
      damped.y += (-ptr.y * maxTilt - damped.y) * damp;
      place(damped.x, damped.y);

      if (!reduce) {
        for (var i = 0; i < tracks.length; i++) {
          var target = hovered === i ? 0 : base[i];
          var ease = 1 - Math.exp(-dt / (target === 0 ? 0.16 : 0.28));
          velocities[i] += (target - velocities[i]) * ease;
          var v = offsets[i] + velocities[i] * dt;
          v = ((v % copyH[i]) + copyH[i]) % copyH[i];
          offsets[i] = v;
          tracks[i].style.transform = 'translate3d(0,' + (-v) + 'px,0)';
        }
      }
      requestAnimationFrame(frame);
    }

    Promise.all(pending).then(build);
  }

  function boot() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-dw]'), init);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
