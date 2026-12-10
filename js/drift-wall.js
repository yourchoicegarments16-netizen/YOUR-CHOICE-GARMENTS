/* Perspective drift wall of client photos (port of React Bits DriftWall).
   Markup: <div class="dw" data-dw aria-label="..."><div class="dw-plane"></div></div>
   Every tile links to its programme card on /portfolio. */
(function () {
  'use strict';

  /* photo, programme name, portfolio anchor */
  var ITEMS = [
    ['assets/portfolio/aidni-01.jpg', 'AIDNI Express Line', 'aidni-express-line'],
    ['assets/portfolio/aidni-03.jpg', 'AIDNI Express Line', 'aidni-express-line'],
    ['assets/portfolio/custom-sports-kcircle-01.jpg', 'Custom Sports Jerseys', 'custom-sports-jerseys'],
    ['assets/portfolio/custom-sports-kcircle-02.jpg', 'Custom Sports Jerseys', 'custom-sports-jerseys'],
    ['assets/portfolio/danke-dieu-05.jpg', 'Danke Dieu', 'danke-dieu'],
    ['assets/portfolio/danke-dieu-06.jpg', 'Danke Dieu', 'danke-dieu'],
    ['assets/portfolio/danke-dieu-07.jpg', 'Danke Dieu', 'danke-dieu'],
    ['assets/portfolio/engarde-fencing-02.jpg', 'En Garde Fencing Academy', 'en-garde-fencing'],
    ['assets/portfolio/engarde-fencing-03.jpg', 'En Garde Fencing Academy', 'en-garde-fencing'],
    ['assets/portfolio/five-star-solutions-01.jpg', 'Five Star Solutions', 'five-star-solutions'],
    ['assets/portfolio/five-star-solutions-02.jpg', 'Five Star Solutions', 'five-star-solutions'],
    ['assets/portfolio/five-star-solutions-03.jpg', 'Five Star Solutions', 'five-star-solutions'],
    ['assets/portfolio/five-star-solutions-04.jpg', 'Five Star Solutions', 'five-star-solutions'],
    ['assets/portfolio/hanon-systems-01.jpg', 'Hanon Systems', 'hanon-corporate'],
    ['assets/portfolio/hunts-world-02.jpg', 'Hunts World', 'hunts-world'],
    ['assets/portfolio/hunts-world-03.jpg', 'Hunts World', 'hunts-world'],
    ['assets/portfolio/kraftcare-01.jpg', 'Kraftcare Car Wash', 'kraftcare-car-wash'],
    ['assets/portfolio/kraftcare-02.jpg', 'Kraftcare Car Wash', 'kraftcare-car-wash'],
    ['assets/portfolio/moon-bowl-01.jpg', 'Moon Bowl Restaurant', 'moon-bowl'],
    ['assets/portfolio/moon-bowl-03.jpg', 'Moon Bowl Restaurant', 'moon-bowl'],
    ['assets/portfolio/pattarai-pixels-02.jpg', 'The Wedding Pattarai', 'the-wedding-pattarai'],
    ['assets/portfolio/pattarai-pixels-03.jpg', 'The Wedding Pattarai', 'the-wedding-pattarai'],
    ['assets/portfolio/quirky-crew-01.jpg', 'QuirkyCrew', 'quirkycrew'],
    ['assets/portfolio/sharon-tea-01.jpg', 'Sharon Tea', 'sharon-tea'],
    ['assets/portfolio/sharon-tea-02.jpg', 'Sharon Tea', 'sharon-tea'],
    ['assets/portfolio/sharon-tea-04.jpg', 'Sharon Tea', 'sharon-tea'],
    ['assets/portfolio/sigma-01.jpg', 'SIGMA', 'sigma'],
    ['assets/portfolio/sigma-02.jpg', 'SIGMA', 'sigma'],
    ['assets/portfolio/sigma-03.jpg', 'SIGMA', 'sigma'],
    ['assets/portfolio/sigma-04.jpg', 'SIGMA', 'sigma'],
    ['assets/portfolio/tata-motors-01.jpg', 'Tata Group', 'tata-group'],
    ['assets/portfolio/visteon-01.jpg', 'Visteon', 'visteon'],
    ['assets/portfolio/visteon-02.jpg', 'Visteon', 'visteon']
  ];

  function tile(item, col, dup) {
    return '<a class="dw-tile" data-col="' + col + '" href="portfolio#' + item[2] + '"' +
      (dup ? ' tabindex="-1" aria-hidden="true"' : '') + '>' +
      '<span class="dw-inner"><img src="' + item[0] + '" alt="' +
      (dup ? '' : 'Garment produced for ' + item[1]) + '" loading="lazy" decoding="async">' +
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

    var wallH = wall.getBoundingClientRect().height || 320;
    var count = Math.max(3, Math.min(6, Math.round(window.innerWidth / ((tileW + gap) * 1.35))));
    var tracks = [], offsets = [], velocities = [], base = [], copyH = [];

    function columnFactor(i) {
      var pseudo = ((i * 0.6180339887 + 0.35) % 1) * 2 - 1;
      return 1 + VARIANCE * pseudo;
    }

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

    function place(px, py) {
      plane.style.transform = 'translate(-50%,-50%) scale(1.18) rotateX(' + (TILT + py) +
        'deg) rotateY(' + (TURN + px) + 'deg) translateZ(' + (-DEPTH) + 'px)';
    }
    place(0, 0);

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
    requestAnimationFrame(frame);
  }

  function boot() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-dw]'), init);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
