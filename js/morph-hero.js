/* Home hero morph slider (port of React Bits MorphSlider, melt transition).
   Progressive enhancement: the CSS slideshow stays unless WebGL and all
   images are ready, so the hero still works everywhere. */
(function () {
  'use strict';

  var VERT =
    'attribute vec2 position;varying vec2 vUv;' +
    'void main(){vUv=position*0.5+0.5;gl_Position=vec4(position,0.0,1.0);}';

  var FRAG = [
    'precision highp float;',
    'uniform sampler2D tCurrent;uniform sampler2D tNext;',
    'uniform vec2 uResolution;uniform vec2 uCurrentSize;uniform vec2 uNextSize;',
    'uniform float uProgress;uniform float uIntensity;uniform float uScale;',
    'uniform float uAberration;uniform float uDrift;uniform float uTime;uniform float uReduce;',
    'uniform vec3 uOverlay;varying vec2 vUv;',
    'const float PI=3.14159265359;',
    'float hash21(vec2 p){vec3 p3=fract(vec3(p.xyx)*0.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}',
    'float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);vec2 u=f*f*(3.0-2.0*f);',
    ' float a=hash21(i);float b=hash21(i+vec2(1.0,0.0));float c=hash21(i+vec2(0.0,1.0));float d=hash21(i+vec2(1.0,1.0));',
    ' return mix(mix(a,b,u.x),mix(c,d,u.x),u.y);}',
    'float fbm(vec2 p){float v=0.0;float a=0.5;for(int i=0;i<5;i++){v+=a*noise(p);p*=2.0;a*=0.5;}return v;}',
    'vec2 coverUV(vec2 uv,vec2 res,vec2 img){',
    ' float rA=res.x/max(res.y,1.0);float iA=img.x/max(img.y,1.0);vec2 s=vec2(1.0);float ratio=rA/max(iA,0.0001);',
    ' if(ratio>1.0){s.y=1.0/ratio;}else{s.x=ratio;}',
    ' return (uv-0.5)*s+0.5;}',
    'void main(){',
    ' float p=clamp(uProgress,0.0,1.0);float env=sin(p*PI);',
    ' vec2 uv=vUv;',
    ' uv+=vec2(sin(uTime*0.25+uv.y*4.0),cos(uTime*0.22+uv.x*4.0))*uDrift*0.008;',
    ' uv=(uv-0.5)*(1.0-uDrift*0.02*sin(uTime*0.4))+0.5;',
    ' vec2 uvC=uv;vec2 uvN=uv;float m=smoothstep(0.0,1.0,p);',
    ' if(uReduce<0.5){',
    '  float nn=fbm(uv*uScale+uTime*0.03);',
    '  float warp=fbm(uv*uScale*1.7-uTime*0.02);',
    '  vec2 g=vec2(nn,warp)-0.5;',
    '  uvC=uv+g*uIntensity*0.5*p;',
    '  uvN=uv-g*uIntensity*0.5*(1.0-p);',
    '  m=smoothstep(nn-0.15,nn+0.15,p);',
    ' }',
    ' vec2 sC=coverUV(uvC,uResolution,uCurrentSize);',
    ' vec2 sN=coverUV(uvN,uResolution,uNextSize);',
    ' float ca=uReduce<0.5?uAberration*env*0.03:0.0;',
    ' vec3 colC=vec3(texture2D(tCurrent,sC+vec2(ca,0.0)).r,texture2D(tCurrent,sC).g,texture2D(tCurrent,sC-vec2(ca,0.0)).b);',
    ' vec3 colN=vec3(texture2D(tNext,sN+vec2(ca,0.0)).r,texture2D(tNext,sN).g,texture2D(tNext,sN-vec2(ca,0.0)).b);',
    ' vec3 col=mix(colC,colN,m);',
    ' float vig=smoothstep(1.25,0.25,length(uv-0.5));',
    ' col=mix(col,uOverlay,(1.0-vig)*0.28);',
    ' gl_FragColor=vec4(col,1.0);',
    '}'
  ].join('\n');

  function easeInOut(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function hexToRgb(hex) {
    var h = (hex || '#000000').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16) || 0;
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }

  function compile(gl, type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  }

  function textureFrom(gl, source, w, h) {
    var t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (source) {
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    } else {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, Math.max(w, 1), Math.max(h, 1), 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    }
    return t;
  }

  window.initHeroMorph = function (opts) {
    var el = opts && opts.container;
    var images = (opts && opts.images) || [];
    if (!el || images.length < 2) return null;

    var canvas = document.createElement('canvas');
    canvas.className = 'hero-morph-canvas';
    var gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) return null;

    var loaded = 0, imgs = [], sizes = [];
    var api = null;

    for (var i = 0; i < images.length; i++) {
      (function (n) {
        var im = new Image();
        im.decoding = 'async';
        im.onload = function () {
          imgs[n] = im;
          sizes[n] = [im.naturalWidth || 1, im.naturalHeight || 1];
          if (++loaded === images.length) boot();
        };
        im.onerror = function () {
          if (++loaded === images.length) boot();
        };
        im.src = images[n];
      })(i);
    }

    function boot() {
      for (var k = 0; k < images.length; k++) if (!imgs[k]) return;
      var vs = compile(gl, gl.VERTEX_SHADER, VERT);
      var fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
      if (!vs || !fs) return;
      var prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
      gl.useProgram(prog);

      var buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(prog, 'position');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

      var U = {};
      ['tCurrent', 'tNext', 'uResolution', 'uCurrentSize', 'uNextSize', 'uProgress',
        'uIntensity', 'uScale', 'uAberration', 'uDrift', 'uTime', 'uReduce', 'uOverlay']
        .forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });

      var tex = images.map(function (_, n) { return textureFrom(gl, imgs[n], sizes[n][0], sizes[n][1]); });
      var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var current = 0, next = 0, animating = false, started = 0, last = null;
      var DURATION = reduce ? 0.6 : 1.1;
      var interval = opts.interval || 6000;
      var timer = null, visible = true, raf = 0;
      var overlay = hexToRgb(opts.overlay || '#081028');

      gl.uniform1f(U.uIntensity, 0.55);
      gl.uniform1f(U.uScale, 2.4);
      gl.uniform1f(U.uAberration, 0.35);
      gl.uniform1f(U.uDrift, reduce ? 0 : 0.4);
      gl.uniform1f(U.uReduce, reduce ? 1 : 0);
      gl.uniform3fv(U.uOverlay, overlay);
      gl.uniform1i(U.tCurrent, 0);
      gl.uniform1i(U.tNext, 1);
      gl.uniform1f(U.uProgress, 0);
      gl.uniform2fv(U.uCurrentSize, sizes[current]);
      gl.uniform2fv(U.uNextSize, sizes[current]);

      function bindTextures(moving) {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, tex[current]);
        gl.uniform2fv(U.uCurrentSize, sizes[current]);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, tex[moving ? next : current]);
        gl.uniform2fv(U.uNextSize, sizes[moving ? next : current]);
      }
      bindTextures(false);

      function resize() {
        var r = el.getBoundingClientRect();
        var dpr = Math.min(window.devicePixelRatio || 1, 1.25);
        var w = Math.max(1, Math.round(r.width * dpr));
        var h = Math.max(1, Math.round(r.height * dpr));
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
        gl.uniform2fv(U.uResolution, [w, h]);
      }

      function draw(t) {
        gl.uniform1f(U.uTime, t * 0.001);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }

      function goTo(index) {
        if (!api || animating || index === current) return;
        next = index;
        animating = true;
        started = 0;
        bindTextures(true);
        gl.uniform1f(U.uProgress, 0);
        schedule();
      }

      function commit() {
        current = next;
        animating = false;
        gl.uniform1f(U.uProgress, 0);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, tex[current]);
        gl.uniform2fv(U.uCurrentSize, sizes[current]);
        if (opts.onIndex) opts.onIndex(current);
        schedule();
      }

      function schedule() {
        if (timer) clearTimeout(timer);
        timer = setTimeout(function () { api.next(); }, interval);
      }

      function frame(t) {
        if (!visible) { raf = requestAnimationFrame(frame); return; }
        if (animating) {
          if (!started) started = t;
          var p = Math.min(1, (t - started) / (DURATION * 1000));
          gl.uniform1f(U.uProgress, easeInOut(p));
          if (p >= 1) commit();
        }
        draw(t);
        raf = requestAnimationFrame(frame);
      }

      el.appendChild(canvas);
      el.classList.add('has-morph');
      resize();
      window.addEventListener('resize', resize);

      if (window.IntersectionObserver) {
        new IntersectionObserver(function (entries) {
          visible = entries[0].isIntersecting;
        }, { threshold: 0 }).observe(canvas);
      }

      canvas.addEventListener('webglcontextlost', function (e) {
        e.preventDefault();
        cancelAnimationFrame(raf);
        if (timer) clearTimeout(timer);
      });

      api = {
        goTo: function (index) {
          if (animating) return;
          var n = ((index % images.length) + images.length) % images.length;
          if (n === current) return;
          next = n;
          animating = true;
          started = 0;
          bindTextures(true);
          gl.uniform1f(U.uProgress, 0);
          schedule();
        },
        next: function () {
          if (animating) return;
          goTo(current + 1 > images.length - 1 ? 0 : current + 1);
        },
        start: function () { schedule(); }
      };

      draw(performance.now());
      raf = requestAnimationFrame(frame);
      if (opts.onReady) opts.onReady();
    }

    return {
      goTo: function (i) { if (api) api.goTo(i); },
      next: function () { if (api) api.next(); },
      start: function () { if (api) api.start(); }
    };
  };
})();
