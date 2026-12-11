(function () {
  'use strict';
  var PAPER = { A4: [210, 297], A3: [297, 420], A2: [420, 594] };
  var FONTS = { cinzel: 'var(--f-cinzel)', cormorant: 'var(--f-cormorant)', playfair: 'var(--f-playfair)', inter: 'var(--f-inter)' };
  var MM = 96 / 25.4;
  var $ = function (id) { return document.getElementById(id); };
  var S = { paper: 'A4', shape: 'square', fill: 'solid' };

  var poster = $('poster'), box = $('sheetBox'), grid = $('grid'), wrap = $('gridWrap');
  var head = $('head'), foot = $('foot'), title = $('title'), quote = $('quote'), author = $('author'), labels = $('labels');

  function num(id) { return parseFloat($(id).value); }
  function setOut(id, txt) { $(id + 'Out').textContent = txt; }

  function seg(id, key) {
    var btns = $(id).querySelectorAll('button');
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        S[key] = b.dataset.v;
        btns.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        render();
      });
    });
  }
  seg('paper', 'paper'); seg('shape', 'shape'); seg('fill', 'fill');

  function clampAge(v) { return Math.max(0, Math.min(100, isNaN(v) ? 0 : Math.round(v))); }
  $('age').addEventListener('input', function () { $('ageNum').value = this.value; render(); });
  $('ageNum').addEventListener('input', function () { var v = clampAge(parseFloat(this.value)); $('age').value = v; render(); });
  $('ageNum').addEventListener('blur', function () { this.value = $('age').value; });

  ['titleFont', 'quoteFont', 'quoteSize', 'life', 'spread', 'size', 'stroke', 'midGap', 'decGap',
   'weekLabels', 'ageMarks', 'markerSize', 'titleText', 'quoteText', 'authorText'].forEach(function (id) {
    $(id).addEventListener('input', render);
    $(id).addEventListener('change', render);
  });

  function buildGrid(years, filled, o) {
    var frag = document.createDocumentFragment();
    for (var y = 0; y < years; y++) {
      var row = document.createElement('div');
      row.className = 'row';
      if (y + 1 < years) row.style.marginBottom = ((y + 1) % 10 === 0 ? o.decade : o.gap) + 'mm';
      row.style.gap = o.gap + 'mm';
      for (var w = 0; w < 52; w++) {
        var c = document.createElement('i');
        var cls = 'c';
        if (y * 52 + w < filled) cls += ' f' + (S.fill === 'solid' ? '' : ' ' + S.fill);
        if (S.shape === 'round') cls += ' round';
        c.className = cls;
        if (w === 26) c.style.marginLeft = Math.max(0, o.mid - o.gap) + 'mm';
        row.appendChild(c);
      }
      if (o.marks && (y + 1) % 5 === 0) {
        var a = document.createElement('span');
        a.className = 'age';
        a.textContent = y + 1;
        row.appendChild(a);
      }
      frag.appendChild(row);
    }
    grid.replaceChildren(frag);
  }

  function render() {
    var dim = PAPER[S.paper], W = dim[0], H = dim[1], k = W / 210;
    var age = clampAge(num('age')), years = Math.round(num('life'));
    var spread = num('spread'), boxScale = num('size'), stroke = num('stroke');
    var midMul = num('midGap'), decMul = num('decGap');
    var marks = $('ageMarks').checked, showLabels = $('weekLabels').checked;
    var ageFont = num('markerSize') * k;

    setOut('age', age);
    setOut('life', years + ' yrs');
    setOut('spread', Math.round(spread * 100) + '%');
    setOut('size', Math.round(boxScale * 100) + '%');
    setOut('stroke', stroke.toFixed(2) + ' mm');
    setOut('midGap', midMul.toFixed(1) + '×');
    setOut('decGap', decMul.toFixed(1) + '×');
    setOut('quoteSize', num('quoteSize').toFixed(1));
    setOut('markerSize', num('markerSize').toFixed(1) + ' mm');

    document.documentElement.style.setProperty('--W', W + 'mm');
    document.documentElement.style.setProperty('--H', H + 'mm');
    $('pageRule').textContent = '@page { size: ' + W + 'mm ' + H + 'mm; margin: 0; }';
    poster.style.width = W + 'mm';
    poster.style.height = H + 'mm';

    // Text blocks
    title.textContent = $('titleText').value;
    title.style.fontFamily = FONTS[$('titleFont').value];
    title.style.fontSize = (10.5 * k) + 'mm';
    head.style.padding = (0.025 * H) + 'mm ' + (0.06 * W) + 'mm ' + (0.015 * H) + 'mm';
    quote.textContent = '\u201C' + $('quoteText').value.trim() + '\u201D';
    quote.style.fontFamily = FONTS[$('quoteFont').value];
    quote.style.fontSize = (num('quoteSize') * k) + 'mm';
    quote.style.lineHeight = '1.45';
    quote.style.maxWidth = (0.72 * W) + 'mm';
    quote.style.margin = '0 auto';
    author.textContent = $('authorText').value;
    author.style.fontSize = (2.6 * k) + 'mm';
    author.style.marginTop = (3.5 * k) + 'mm';
    foot.style.padding = (0.012 * H) + 'mm ' + (0.06 * W) + 'mm ' + (0.025 * H) + 'mm';

    labels.style.display = showLabels ? 'flex' : 'none';
    var labelH = showLabels ? 4.5 * k : 0;
    labels.style.fontSize = (2.2 * k) + 'mm';
    labels.style.height = labelH + 'mm';

    // Fit the grid between header and footer
    var headH = head.offsetHeight / MM, footH = foot.offsetHeight / MM;
    var availH = H - headH - footH - labelH;
    // Reserve room for the markers as well as a small page margin.
    var markerGap = 0.8 * k;
    var markerReserve = marks ? markerGap + 3 * ageFont : 0;
    var availW = 0.92 * W - markerReserve - 0.5;
    var decades = Math.floor((years - 1) / 10);
    // Boxes can outgrow 100% by eating into the spacing; keep a hairline gap.
    var sizeRatio = Math.min(boxScale, 1 + spread - 0.06);
    var unitsW = sizeRatio + 51 * (1 + spread) + Math.max(0, midMul - spread);
    var unitsH = sizeRatio + (years - 1) * (1 + spread) + decades * decMul;
    var sFull = Math.max(0, Math.min(availW / unitsW, availH / unitsH));
    var s = sFull * sizeRatio;
    var slack = sFull - s; // keeps the cell pitch constant when boxes shrink
    var gap = sFull * spread + slack;
    var o = { gap: gap, mid: Math.max(0, sFull * midMul + slack),
              decade: gap + sFull * decMul, marks: marks };

    buildGrid(years, Math.min(age * 52, years * 52), o);
    wrap.style.left = (-markerReserve / 2) + 'mm';
    var bw = Math.min(stroke, s / 3);
    var css = grid.getElementsByClassName('c');
    for (var i = 0; i < css.length; i++) {
      var st = css[i].style;
      st.width = st.height = s + 'mm';
      st.borderWidth = bw + 'mm';
    }
    var ages = grid.querySelectorAll('.age');
    ages.forEach(function (a) {
      a.style.fontSize = ageFont + 'mm';
      a.style.left = '100%';
      a.style.marginLeft = markerGap + 'mm';
    });

    // Preview scaling
    var m = $('sheetBox').parentElement;
    var availPxW = m.clientWidth - 72, availPxH = m.clientHeight - 72;
    var sc = Math.min(availPxW / (W * MM), availPxH / (H * MM), 1.6);
    sc = Math.max(sc, 0.1);
    if (window.matchMedia('print').matches) sc = 1;
    box.style.width = (W * MM * sc) + 'px';
    box.style.height = (H * MM * sc) + 'px';
    poster.style.transform = 'scale(' + sc + ')';
  }

  $('print').addEventListener('click', function () { window.print(); });
  window.addEventListener('resize', render);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(render);
  window.matchMedia('print').addEventListener && window.matchMedia('print').addEventListener('change', render);
  render();
})();
