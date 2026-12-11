(function () {
  'use strict';

  var PAPER = { A4: [210, 297], A3: [297, 420], A2: [420, 594] };
  var FONTS = { cinzel: 'var(--f-cinzel)', cormorant: 'var(--f-cormorant)', playfair: 'var(--f-playfair)', inter: 'var(--f-inter)' };
  var MM = 96 / 25.4;
  var $ = function (id) { return document.getElementById(id); };
  var C = {
    age: { type: 'number', value: 30, default: 30, min: 0, max: 100, step: 1, ids: ['age', 'ageNum'] },
    paper: { type: 'enum', value: 'A4', default: 'A4', values: ['A4', 'A3', 'A2'], id: 'paper' },
    pagePadding: { type: 'number', value: 8, default: 8, min: 0, max: 25, step: 0.5, id: 'pagePadding' },
    titleFont: { type: 'enum', value: 'cinzel', default: 'cinzel', values: Object.keys(FONTS), id: 'titleFont' },
    quoteFont: { type: 'enum', value: 'cormorant', default: 'cormorant', values: Object.keys(FONTS), id: 'quoteFont' },
    quoteSize: { type: 'number', value: 4, default: 4, min: 3, max: 9, step: 0.1, id: 'quoteSize' },
    life: { type: 'number', value: 80, default: 80, min: 40, max: 100, step: 1, id: 'life' },
    spread: { type: 'number', value: 0.8, default: 0.8, min: 0.1, max: 1, step: 0.01, id: 'spread' },
    size: { type: 'number', value: 1, default: 1, min: 0.5, max: 1.6, step: 0.01, id: 'size' },
    stroke: { type: 'number', value: 0.17, default: 0.17, min: 0.13, max: 0.2, step: 0.01, id: 'stroke' },
    shape: { type: 'enum', value: 'square', default: 'square', values: ['square', 'round'], id: 'shape' },
    fill: { type: 'enum', value: 'solid', default: 'solid', values: ['solid', 'hatch', 'dot'], id: 'fill' },
    midGap: { type: 'number', value: 1.8, default: 1.8, min: 0, max: 4, step: 0.1, id: 'midGap' },
    decGap: { type: 'number', value: 1, default: 1, min: 0, max: 3, step: 0.1, id: 'decGap' },
    weekLabels: { type: 'boolean', value: false, default: false, id: 'weekLabels' },
    ageMarks: { type: 'boolean', value: true, default: true, id: 'ageMarks' },
    markerSize: { type: 'number', value: 1.8, default: 1.8, min: 1, max: 3.5, step: 0.1, id: 'markerSize' },
    titleText: { type: 'text', value: 'Memento Mori', default: 'Memento Mori', id: 'titleText' },
    quoteText: { type: 'text', value: 'It is not that we have a short time to live, but that we waste a lot of it. Life is long enough, and a sufficiently generous amount has been given to us for the highest achievements if it were all well invested.', default: 'It is not that we have a short time to live, but that we waste a lot of it. Life is long enough, and a sufficiently generous amount has been given to us for the highest achievements if it were all well invested.', id: 'quoteText' },
    authorText: { type: 'text', value: 'Seneca', default: 'Seneca', id: 'authorText' },
    zoom: { type: 'number', value: 1, default: 1, min: 0.25, max: 4, step: 0.25 },
    previewFrame: { type: 'boolean', value: true, default: true, id: 'previewFrame' },
    view: { type: 'enum', value: 'editor', default: 'editor', values: ['editor', 'poster', 'presentation'] }
  };
  var previewScale = 1, gridSnapFrame = 0;

  var poster = $('poster'), box = $('sheetBox'), grid = $('grid'), wrap = $('gridWrap');
  var head = $('head'), foot = $('foot'), title = $('title'), quote = $('quote'), author = $('author'), labels = $('labels');
  var previewGrid = document.createElement('div');
  var presentationGrid = document.createElement('div');
  var vectorGrid = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  previewGrid.className = 'grid-preview';
  previewGrid.setAttribute('aria-hidden', 'true');
  box.appendChild(previewGrid);
  presentationGrid.id = 'presentationGrid';
  presentationGrid.setAttribute('aria-label', 'Life in weeks calendar');
  wrap.appendChild(presentationGrid);
  vectorGrid.classList.add('grid-vector');
  vectorGrid.setAttribute('aria-hidden', 'true');
  wrap.appendChild(vectorGrid);

  function setOut(id, txt) { $(id + 'Out').textContent = txt; }

  function decimals(step) {
    var text = String(step), dot = text.indexOf('.');
    return dot === -1 ? 0 : text.length - dot - 1;
  }

  function validate(def, raw) {
    if (raw === null) return def.default;
    if (def.type === 'text') return raw;
    if (def.type === 'boolean') {
      if (raw === '1' || raw === 'true') return true;
      if (raw === '0' || raw === 'false') return false;
      return def.default;
    }
    if (def.type === 'enum') return def.values.indexOf(raw) === -1 ? def.default : raw;
    if (String(raw).trim() === '') return def.default;
    var value = Number(raw);
    if (!isFinite(value)) return def.default;
    value = Math.max(def.min, Math.min(def.max, value));
    value = def.min + Math.round((value - def.min) / def.step) * def.step;
    value = Math.max(def.min, Math.min(def.max, value));
    return Number(value.toFixed(decimals(def.step)));
  }

  function serialize(def, value) {
    if (def.type === 'boolean') return value ? '1' : '0';
    return String(value);
  }

  function readUrl() {
    var params = new URLSearchParams(window.location.search);
    Object.keys(C).forEach(function (key) { C[key].value = validate(C[key], params.get(key)); });
    return params;
  }

  function replaceUrlFromConfig(mode, state) {
    var params = new URLSearchParams(window.location.search);
    Object.keys(C).forEach(function (key) {
      params.delete(key);
      params.append(key, serialize(C[key], C[key].value));
    });
    var query = params.toString();
    var next = window.location.pathname + (query ? '?' + query : '') + window.location.hash;
    try {
      if (next !== window.location.pathname + window.location.search + window.location.hash) {
        window.history[mode === 'push' ? 'pushState' : 'replaceState'](state === undefined ? window.history.state : state, '', next);
      }
      $('urlStatus').textContent = '';
    } catch (error) {
      $('urlStatus').textContent = 'This browser could not update the settings URL.';
    }
  }

  function setSegment(id, value) {
    $(id).querySelectorAll('button').forEach(function (button) {
      button.setAttribute('aria-pressed', button.dataset.v === value ? 'true' : 'false');
    });
  }

  function applyConfigToControls() {
    document.body.classList.toggle('poster-view', C.view.value === 'poster');
    document.body.classList.toggle('presentation-view', C.view.value === 'presentation');
    document.body.classList.toggle('editor-view', C.view.value === 'editor');
    Object.keys(C).forEach(function (key) {
      var def = C[key], value = def.value;
      if (def.type === 'number') {
        if (def.ids || def.id) (def.ids || [def.id]).forEach(function (id) { $(id).value = value; });
      } else if (def.type === 'boolean') {
        $(def.id).checked = value;
      } else if (def.type === 'enum') {
        if (!def.id) return;
        var group = $(def.id);
        if (group.tagName === 'SELECT') group.value = value;
        else setSegment(def.id, value);
      } else {
        $(def.id).value = value;
      }
    });
  }

  function commitFromControl(key, raw) {
    C[key].value = validate(C[key], raw);
    replaceUrlFromConfig();
    readUrl();
    applyConfigToControls();
    render();
  }

  function bindControls() {
    Object.keys(C).forEach(function (key) {
      var def = C[key];
      if (def.id === 'paper' || def.id === 'shape' || def.id === 'fill') {
        var buttons = $(def.id).querySelectorAll('button');
        buttons.forEach(function (button) {
          button.addEventListener('click', function () { commitFromControl(key, button.dataset.v); });
        });
      } else if (def.ids || def.id) {
        var ids = def.ids || [def.id];
        ids.forEach(function (id) {
          var control = $(id);
          control.addEventListener('input', function () {
            if (id === 'ageNum' && control.value === '') return;
            commitFromControl(key, def.type === 'boolean' ? (control.checked ? '1' : '0') : control.value);
          });
          control.addEventListener('change', function () {
            commitFromControl(key, def.type === 'boolean' ? (control.checked ? '1' : '0') : control.value);
          });
          if (id === 'ageNum') control.addEventListener('blur', applyConfigToControls);
        });
      }
    });
  }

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
        if (y * 52 + w < filled) cls += ' f' + (C.fill.value === 'solid' ? '' : ' ' + C.fill.value);
        if (C.shape.value === 'round') cls += ' round';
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

  function buildPresentationGrid(years, filled) {
    var split = Math.ceil(years / 2);
    var ranges = [[0, split], [split, years]];
    var frag = document.createDocumentFragment();
    ranges.forEach(function (range) {
      if (range[0] >= range[1]) return;
      var block = document.createElement('section');
      block.className = 'presentation-block';
      block.setAttribute('aria-label', 'Years ' + (range[0] + 1) + ' to ' + range[1]);

      var heading = document.createElement('div');
      heading.className = 'presentation-block-heading';
      heading.innerHTML = '<span>Years ' + String(range[0] + 1).padStart(2, '0') + '\u2013' +
        String(range[1]).padStart(2, '0') + '</span><span>' + (range[1] - range[0]) + ' rows</span>';
      block.appendChild(heading);

      var axis = document.createElement('div');
      axis.className = 'presentation-axis';
      ['1', '13', '26', '39', '52'].forEach(function (week) {
        var label = document.createElement('span');
        label.textContent = week;
        axis.appendChild(label);
      });
      block.appendChild(axis);

      var rows = document.createElement('div');
      rows.className = 'presentation-years';
      for (var y = range[0]; y < range[1]; y++) {
        var row = document.createElement('div');
        row.className = 'presentation-row';
        row.dataset.year = String(y + 1);
        for (var w = 0; w < 52; w++) {
          var cell = document.createElement('i');
          var cls = 'pcell c';
          if (y * 52 + w < filled) cls += ' f' + (C.fill.value === 'solid' ? '' : ' ' + C.fill.value);
          if (C.shape.value === 'round') cls += ' round';
          cell.className = cls;
          row.appendChild(cell);
        }
        if (C.ageMarks.value && (y + 1) % 5 === 0) {
          var age = document.createElement('span');
          age.className = 'presentation-age';
          age.textContent = y + 1;
          row.appendChild(age);
        }
        rows.appendChild(row);
      }
      block.appendChild(rows);
      frag.appendChild(block);
    });
    presentationGrid.replaceChildren(frag);
  }

  function buildVectorGrid(years, filled, size, stroke, o, labelHeight) {
    var ns = 'http://www.w3.org/2000/svg';
    function element(name, attributes) {
      var node = document.createElementNS(ns, name);
      Object.keys(attributes).forEach(function (key) { node.setAttribute(key, attributes[key]); });
      return node;
    }

    if (size <= 0) {
      vectorGrid.replaceChildren();
      return;
    }
    var width = 52 * size + 51 * o.gap + Math.max(0, o.mid - o.gap);
    var height = years * size + (years - 1) * o.gap + Math.floor((years - 1) / 10) * (o.decade - o.gap);
    vectorGrid.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    vectorGrid.style.width = width + 'mm';
    vectorGrid.style.height = height + 'mm';
    vectorGrid.style.top = labelHeight + 'mm';

    var defs = element('defs', {});
    var side = size - stroke;
    var radius = C.shape.value === 'round' ? Math.max(0, size * 0.22 - stroke / 2) : 0;
    if (C.fill.value === 'hatch') {
      var pitch = size * 0.55;
      var pattern = element('pattern', { id: 'grid-hatch', width: pitch, height: pitch, patternUnits: 'userSpaceOnUse' });
      pattern.appendChild(element('path', {
        d: 'M ' + -pitch + ' 0 l ' + (2 * pitch) + ' ' + (2 * pitch) +
          ' M 0 ' + -pitch + ' l ' + (2 * pitch) + ' ' + (2 * pitch) +
          ' M 0 ' + (2 * pitch) + ' l ' + (2 * pitch) + ' ' + (-2 * pitch) +
          ' M ' + -pitch + ' ' + pitch + ' l ' + (2 * pitch) + ' ' + (-2 * pitch),
        stroke: '#000', 'stroke-width': size * 0.12
      }));
      defs.appendChild(pattern);
    }

    var outlines = [], fills = [], dots = [];
    var shape = radius
      ? ' h ' + (side - 2 * radius) + ' q ' + radius + ' 0 ' + radius + ' ' + radius +
        ' v ' + (side - 2 * radius) + ' q 0 ' + radius + ' ' + -radius + ' ' + radius +
        ' h ' + -(side - 2 * radius) + ' q ' + -radius + ' 0 ' + -radius + ' ' + -radius +
        ' v ' + -(side - 2 * radius) + ' q 0 ' + -radius + ' ' + radius + ' ' + -radius + ' z'
      : ' h ' + side + ' v ' + side + ' h ' + -side + ' z';
    var y = 0;
    for (var row = 0; row < years; row++) {
      for (var col = 0; col < 52; col++) {
        var x = col * (size + o.gap) + (col >= 26 ? Math.max(0, o.mid - o.gap) : 0);
        var isFilled = row * 52 + col < filled;
        var path = 'M ' + (x + stroke / 2 + radius) + ' ' + (y + stroke / 2) + shape;
        outlines.push(path);
        if (isFilled && C.fill.value !== 'dot') fills.push(path);
        if (isFilled && C.fill.value === 'dot') {
          var dotRadius = Math.min(size * 0.38, side / 2 - stroke / 2);
          dots.push('M ' + (x + size / 2 - dotRadius) + ' ' + (y + size / 2) +
            ' a ' + dotRadius + ' ' + dotRadius + ' 0 1 0 ' + (2 * dotRadius) + ' 0' +
            ' a ' + dotRadius + ' ' + dotRadius + ' 0 1 0 ' + (-2 * dotRadius) + ' 0 z');
        }
      }
      y += size + ((row + 1) % 10 === 0 ? o.decade : o.gap);
    }
    vectorGrid.replaceChildren(
      defs,
      element('path', { d: fills.join(' '), fill: C.fill.value === 'hatch' ? 'url(#grid-hatch)' : '#000' }),
      element('path', { d: dots.join(' '), fill: '#000' }),
      element('path', { d: outlines.join(' '), fill: 'none', stroke: '#111', 'stroke-width': stroke })
    );
  }

  function render() {
    var dim = PAPER[C.paper.value], W = dim[0], H = dim[1], k = W / 210;
    var age = C.age.value, years = C.life.value;
    var pagePadding = C.pagePadding.value * k;
    var spread = C.spread.value, boxScale = C.size.value, stroke = C.stroke.value;
    var midMul = C.midGap.value, decMul = C.decGap.value;
    var marks = C.ageMarks.value, showLabels = C.weekLabels.value;
    var ageFont = C.markerSize.value * k;

    setOut('age', age);
    setOut('life', years + ' yrs');
    setOut('spread', Math.round(spread * 100) + '%');
    setOut('size', Math.round(boxScale * 100) + '%');
    setOut('stroke', stroke.toFixed(2) + ' mm');
    setOut('midGap', midMul.toFixed(1) + '\u00d7');
    setOut('decGap', decMul.toFixed(1) + '\u00d7');
    setOut('quoteSize', C.quoteSize.value.toFixed(1));
    setOut('pagePadding', C.pagePadding.value.toFixed(1) + ' mm');
    setOut('markerSize', C.markerSize.value.toFixed(1) + ' mm');

    document.documentElement.style.setProperty('--W', W + 'mm');
    document.documentElement.style.setProperty('--H', H + 'mm');
    $('pageRule').textContent = '@page { size: ' + W + 'mm ' + H + 'mm; margin: 0; }';
    poster.style.width = W + 'mm';
    poster.style.height = H + 'mm';
    poster.style.padding = pagePadding + 'mm';

    title.textContent = C.titleText.value;
    title.style.fontFamily = FONTS[C.titleFont.value];
    title.style.fontSize = (8.5 * k) + 'mm';
    head.style.padding = '0 0 ' + (0.015 * H) + 'mm';
    quote.textContent = C.quoteText.value ? '\u201c' + C.quoteText.value + '\u201d' : '';
    quote.style.fontFamily = FONTS[C.quoteFont.value];
    quote.style.fontSize = (C.quoteSize.value * k) + 'mm';
    quote.style.lineHeight = '1.45';
    quote.style.maxWidth = (0.84 * W) + 'mm';
    quote.style.margin = '0 auto';
    author.textContent = C.authorText.value;
    author.style.fontSize = (2.6 * k) + 'mm';
    author.style.marginTop = (3.5 * k) + 'mm';
    foot.style.padding = (0.012 * H) + 'mm 0 0';

    labels.style.display = showLabels ? 'flex' : 'none';
    var labelH = showLabels ? 4.5 * k : 0;
    labels.style.fontSize = (2.2 * k) + 'mm';
    labels.style.height = labelH + 'mm';

    var headH = head.offsetHeight / MM, footH = foot.offsetHeight / MM;
    var availH = H - 2 * pagePadding - headH - footH - labelH;
    var markerGap = 0.8 * k;
    var markerReserve = marks ? markerGap + 3 * ageFont : 0;
    var availW = W - 2 * pagePadding - markerReserve - 0.5;
    var decades = Math.floor((years - 1) / 10);
    var sizeRatio = Math.min(boxScale, 1 + spread - 0.06);
    var unitsW = sizeRatio + 51 * (1 + spread) + Math.max(0, midMul - spread);
    var unitsH = sizeRatio + (years - 1) * (1 + spread) + decades * decMul;
    var sFull = Math.max(0, Math.min(availW / unitsW, availH / unitsH));
    var s = sFull * sizeRatio;
    var slack = sFull - s;
    var gap = sFull * spread + slack;
    var o = { gap: gap, mid: Math.max(0, sFull * midMul + slack), decade: gap + sFull * decMul, marks: marks };

    wrap.style.left = (-markerReserve / 2) + 'mm';
    buildGrid(years, Math.min(age * 52, years * 52), o);
    buildPresentationGrid(years, Math.min(age * 52, years * 52));
    var bw = Math.min(stroke, s / 3);
    buildVectorGrid(years, Math.min(age * 52, years * 52), s, bw, o, labelH);
    var css = grid.getElementsByClassName('c');
    for (var i = 0; i < css.length; i++) {
      css[i].style.width = css[i].style.height = s + 'mm';
      css[i].style.borderWidth = bw + 'mm';
    }
    grid.querySelectorAll('.age').forEach(function (a) {
      a.style.fontSize = ageFont + 'mm';
      a.style.left = '100%';
      a.style.marginLeft = markerGap + 'mm';
    });

    scalePreview();
  }

  function layoutPresentation(years) {
    var m = box.parentElement;
    var viewportW = m.clientWidth || window.innerWidth;
    var viewportH = m.clientHeight || window.innerHeight;
    var margin = Math.max(14, Math.min(48, Math.min(viewportW, viewportH) * 0.04));
    var framePx = Math.max(10, Math.min(18, Math.min(viewportW, viewportH) * 0.014));
    var boxW = Math.max(240, viewportW - margin * 2);
    var boxH = Math.max(300, viewportH - margin * 2);
    var innerW = boxW - framePx * 2;
    var innerH = boxH - framePx * 2;
    var landscape = viewportW / viewportH >= 1.12;
    var padding = landscape
      ? Math.max(24, Math.min(44, innerW * 0.024))
      : Math.max(12, Math.min(24, innerW * 0.055));
    var titleSize = Math.max(22, Math.min(54, innerW * (landscape ? 0.029 : 0.062)));
    var quoteSize = Math.max(12, Math.min(19, innerW * (landscape ? 0.011 : 0.032)));
    var blockGap = landscape ? Math.max(22, Math.min(38, innerW * 0.02)) : Math.max(8, innerW * 0.025);
    var split = Math.ceil(years / 2);
    var columns = landscape ? 2 : 1;
    var axisH = landscape ? 46 : 40;
    var contentW = innerW - padding * 2;
    var blockW = columns === 2 ? (contentW - blockGap) / 2 : contentW;
    var cellGap = Math.max(1, Math.min(3, innerW / 620));
    var markerReserve = C.ageMarks.value ? 16 : 0;
    var widthCell = Math.max(3, (blockW - markerReserve - 51 * cellGap) / 52);
    var topPadding = padding + (landscape ? 0 : 30);

    box.classList.add('framed');
    box.style.setProperty('--frame-width', framePx + 'px');
    box.style.width = boxW + 'px';
    box.style.margin = Math.max(0, margin - 1) + 'px auto';
    poster.style.width = innerW + 'px';
    poster.style.minHeight = innerH + 'px';
    poster.style.height = 'auto';
    poster.style.padding = topPadding + 'px ' + padding + 'px ' + padding + 'px';
    poster.style.transform = 'scale(1)';
    poster.style.setProperty('--presentation-gap', cellGap + 'px');
    poster.style.setProperty('--presentation-axis', axisH + 'px');
    poster.style.setProperty('--presentation-grid-gap', blockGap + 'px');
    poster.classList.toggle('presentation-landscape', landscape);
    presentationGrid.style.gridTemplateColumns = landscape ? 'repeat(2, minmax(0, 1fr))' : '1fr';
    presentationGrid.style.gridTemplateRows = landscape ? '1fr' : 'repeat(2, max-content)';
    title.style.fontSize = titleSize + 'px';
    quote.style.fontSize = quoteSize + 'px';
    author.style.fontSize = Math.max(10, quoteSize * 0.68) + 'px';
    author.style.marginTop = '10px';
    head.style.padding = landscape ? '0 0 12px' : '0 0 8px';
    foot.style.padding = landscape ? '14px 0 0' : '10px 0 0';
    quote.style.maxWidth = Math.min(contentW, 980) + 'px';
    wrap.style.left = '0';
    var maxRows = Math.max(split, years - split);
    var availableGridHeight = innerH - topPadding - padding - head.offsetHeight - foot.offsetHeight;
    var heightCell = (availableGridHeight - axisH - (maxRows - 1) * cellGap) / maxRows;
    var cell = landscape ? Math.max(8, Math.min(widthCell, heightCell)) : widthCell;
    poster.style.setProperty('--presentation-cell', cell + 'px');
    var blocks = presentationGrid.querySelectorAll('.presentation-block');
    var gridHeight = 0;
    blocks.forEach(function (block) {
      var required = block.querySelector('.presentation-block-heading').offsetHeight +
        block.querySelector('.presentation-axis').offsetHeight +
        block.querySelector('.presentation-years').offsetHeight;
      gridHeight = landscape ? Math.max(gridHeight, required) : gridHeight + required;
    });
    if (!landscape) gridHeight += blockGap;
    var requiredInnerHeight = Math.ceil(topPadding + padding + head.offsetHeight + gridHeight + foot.offsetHeight);
    var finalInnerHeight = requiredInnerHeight > innerH ? requiredInnerHeight : Math.floor(innerH);
    poster.style.height = finalInnerHeight + 'px';
    box.style.height = (finalInnerHeight + framePx * 2) + 'px';
    previewScale = 1;
    box.classList.remove('has-grid-preview');
    previewGrid.replaceChildren();
  }

  function clearPresentationLayout() {
    poster.style.minHeight = '';
    poster.style.margin = '';
    poster.classList.remove('presentation-landscape');
    poster.style.removeProperty('--presentation-cell');
    poster.style.removeProperty('--presentation-gap');
    poster.style.removeProperty('--presentation-axis');
    poster.style.removeProperty('--presentation-grid-gap');
    box.style.margin = '';
    presentationGrid.style.gridTemplateColumns = '';
    presentationGrid.style.gridTemplateRows = '';
  }

  function scalePreview() {
    var dim = PAPER[C.paper.value], W = dim[0], H = dim[1];
    var m = box.parentElement;
    var presentation = C.view.value === 'presentation' && !window.matchMedia('print').matches;
    if (presentation) {
      layoutPresentation(C.life.value);
      return;
    }
    clearPresentationLayout();
    var framed = (presentation || C.previewFrame.value) && !window.matchMedia('print').matches;
    var frameMm = framed ? W * 0.025 : 0;
    var margin = 36;
    var availPxW = m.clientWidth - 2 * margin, availPxH = m.clientHeight - 2 * margin;
    var sc = Math.min(availPxW / ((W + 2 * frameMm) * MM), availPxH / ((H + 2 * frameMm) * MM), 1.6);
    sc = Math.max(sc, 0.1);
    if (!presentation) sc *= C.zoom.value;
    if (window.matchMedia('print').matches) sc = 1;
    previewScale = sc;
    var framePx = frameMm * MM * sc;
    box.classList.toggle('framed', framed);
    box.style.setProperty('--frame-width', framePx + 'px');
    box.style.width = (W * MM * sc + 2 * framePx) + 'px';
    box.style.height = (H * MM * sc + 2 * framePx) + 'px';
    poster.style.transform = 'scale(' + sc + ')';
    $('zoomLevel').textContent = Math.round(C.zoom.value * 100) + '%';
    $('zoomOut').disabled = C.zoom.value <= C.zoom.min;
    $('zoomIn').disabled = C.zoom.value >= C.zoom.max;
    scheduleGridSnap();
  }

  function scheduleGridSnap() {
    if (gridSnapFrame) cancelAnimationFrame(gridSnapFrame);
    gridSnapFrame = requestAnimationFrame(function () {
      gridSnapFrame = 0;
      snapGridToDevicePixels();
    });
  }

  function snapGridToDevicePixels() {
    var cells = Array.from(grid.getElementsByClassName('c'));
    if (!cells.length || window.matchMedia('print').matches) {
      box.classList.remove('has-grid-preview');
      previewGrid.replaceChildren();
      return;
    }
    var rects = new Array(cells.length);
    for (var i = 0; i < cells.length; i++) rects[i] = cells[i].getBoundingClientRect();
    var boxRect = box.getBoundingClientRect();
    var borderWidth = parseFloat(window.getComputedStyle(cells[0]).borderLeftWidth) * previewScale;
    var dpr = window.devicePixelRatio || 1;
    if (!isFinite(dpr) || dpr <= 0) dpr = 1;
    var pixel = 1 / dpr;
    var safe = previewScale > 0;
    var minPitch = Infinity;
    var rectByCell = new Map();
    for (var rIndex = 0; rIndex < cells.length; rIndex++) rectByCell.set(cells[rIndex], rects[rIndex]);
    var rows = grid.querySelectorAll('.row');
    for (var r = 0; r < rows.length && safe; r++) {
      var rowCells = Array.from(rows[r].getElementsByClassName('c'));
      var rowRects = rowCells.map(function (cell) { return rectByCell.get(cell); });
      for (var w = 0; w < rowRects.length && safe; w++) {
        var rect = rowRects[w];
        if (rect.width < pixel || rect.height < pixel) safe = false;
        if (w + 1 < rowRects.length) minPitch = Math.min(minPitch, rowRects[w + 1].left - rect.left);
      }
      if (r + 1 < rows.length) {
        var nextRects = Array.from(rows[r + 1].getElementsByClassName('c')).map(function (cell) { return rectByCell.get(cell); });
        for (var n = 0; n < rowRects.length && n < nextRects.length && safe; n++) {
          minPitch = Math.min(minPitch, nextRects[n].top - rowRects[n].top);
        }
      }
    }
    var targetPixels = Math.min(Math.round(rects[0].width * dpr), Math.floor(minPitch * dpr) - 1);
    if (!safe || targetPixels < 1) {
      box.classList.remove('has-grid-preview');
      previewGrid.replaceChildren();
      return;
    }
    var viewport = box.parentElement.getBoundingClientRect();
    var boxOriginX = Math.floor(Math.max(boxRect.left, viewport.left, 0) * dpr);
    var boxOriginY = Math.floor(Math.max(boxRect.top, viewport.top, 0) * dpr);
    var canvasWidth = Math.ceil(Math.min(boxRect.right, viewport.right, window.innerWidth) * dpr) - boxOriginX;
    var canvasHeight = Math.ceil(Math.min(boxRect.bottom, viewport.bottom, window.innerHeight) * dpr) - boxOriginY;
    if (canvasWidth <= 0 || canvasHeight <= 0) {
      box.classList.remove('has-grid-preview');
      previewGrid.replaceChildren();
      return;
    }
    var canvas = document.createElement('canvas');
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;
    canvas.style.left = (boxOriginX / dpr - boxRect.left) + 'px';
    canvas.style.top = (boxOriginY / dpr - boxRect.top) + 'px';
    canvas.style.width = canvasWidth / dpr + 'px';
    canvas.style.height = canvasHeight / dpr + 'px';
    var context = canvas.getContext('2d');
    if (!context) {
      box.classList.remove('has-grid-preview');
      previewGrid.replaceChildren();
      return;
    }
    context.imageSmoothingEnabled = false;
    var borderPixels = Math.max(1, Math.round(borderWidth * dpr));
    var sprites = Object.create(null);
    for (var j = 0; j < cells.length; j++) {
      var rect = rects[j];
      var cellClass = cells[j].className;
      if (!sprites[cellClass]) sprites[cellClass] = makeGridSprite(targetPixels, borderPixels, cellClass);
      var cellX = Math.round(rect.left * dpr) - boxOriginX;
      var cellY = Math.round(rect.top * dpr) - boxOriginY;
      context.drawImage(sprites[cellClass], cellX, cellY);
    }
    previewGrid.replaceChildren(canvas);
    box.classList.add('has-grid-preview');
  }

  function makeGridSprite(size, border, className) {
    var sprite = document.createElement('canvas');
    sprite.width = sprite.height = size;
    var context = sprite.getContext('2d');
    var round = className.indexOf('round') !== -1;
    var filled = className.split(/\s+/).indexOf('f') !== -1;
    var radius = round ? size * 0.22 : 0;

    function shapePath(inset) {
      inset = inset || 0;
      if (!round) {
        context.beginPath();
        context.rect(inset, inset, size - 2 * inset, size - 2 * inset);
        return;
      }
      var r = Math.max(0, radius - inset);
      context.beginPath();
      context.moveTo(inset + r, inset);
      context.lineTo(size - inset - r, inset);
      context.quadraticCurveTo(size - inset, inset, size - inset, inset + r);
      context.lineTo(size - inset, size - inset - r);
      context.quadraticCurveTo(size - inset, size - inset, size - inset - r, size - inset);
      context.lineTo(inset + r, size - inset);
      context.quadraticCurveTo(inset, size - inset, inset, size - inset - r);
      context.lineTo(inset, inset + r);
      context.quadraticCurveTo(inset, inset, inset + r, inset);
      context.closePath();
    }

    context.fillStyle = '#fff';
    shapePath(0);
    context.fill();
    if (filled) {
      context.save();
      shapePath(0);
      context.clip();
      if (className.indexOf('hatch') !== -1) {
        var spacing = Math.max(3, Math.round(size * 0.55));
        var lineWidth = Math.max(1, Math.round(size * 0.12));
        context.strokeStyle = '#000';
        context.lineWidth = lineWidth;
        for (var offset = -size; offset < size * 2; offset += spacing) {
          context.beginPath();
          context.moveTo(offset, 0);
          context.lineTo(offset + size, size);
          context.stroke();
          context.beginPath();
          context.moveTo(offset + size, 0);
          context.lineTo(offset, size);
          context.stroke();
        }
      } else if (className.indexOf('dot') !== -1) {
        context.fillStyle = '#000';
        context.beginPath();
        context.arc(size / 2, size / 2, Math.max(1, size * 0.38), 0, Math.PI * 2);
        context.fill();
      } else {
        context.fillStyle = '#000';
        context.fillRect(0, 0, size, size);
      }
      context.restore();
    }
    context.strokeStyle = '#111';
    context.lineWidth = border;
    if (round) {
      context.fillStyle = '#111';
      shapePath(0);
      context.fill();
      if (filled) {
        context.fillStyle = '#fff';
        shapePath(border);
        context.fill();
        context.save();
        shapePath(border);
        context.clip();
        if (className.indexOf('hatch') !== -1) {
          var innerSpacing = Math.max(3, Math.round(size * 0.55));
          var innerLine = Math.max(1, Math.round(size * 0.12));
          context.strokeStyle = '#000';
          context.lineWidth = innerLine;
          for (var innerOffset = -size; innerOffset < size * 2; innerOffset += innerSpacing) {
            context.beginPath();
            context.moveTo(innerOffset, 0);
            context.lineTo(innerOffset + size, size);
            context.stroke();
            context.beginPath();
            context.moveTo(innerOffset + size, 0);
            context.lineTo(innerOffset, size);
            context.stroke();
          }
        } else if (className.indexOf('dot') !== -1) {
          context.fillStyle = '#000';
          context.beginPath();
          context.arc(size / 2, size / 2, Math.max(1, size * 0.38), 0, Math.PI * 2);
          context.fill();
        } else {
          context.fillStyle = '#000';
          shapePath(border);
          context.fill();
        }
        context.restore();
      } else {
        context.fillStyle = '#fff';
        shapePath(border);
        context.fill();
      }
    } else {
      context.fillStyle = '#111';
      context.fillRect(0, 0, size, Math.min(border, size));
      context.fillRect(0, size - Math.min(border, size), size, Math.min(border, size));
      context.fillRect(0, 0, Math.min(border, size), size);
      context.fillRect(size - Math.min(border, size), 0, Math.min(border, size), size);
    }
    return sprite;
  }

  function showPresentation() {
    C.view.value = 'presentation';
    replaceUrlFromConfig('push', { mementoPresentationReturn: true });
    applyConfigToControls();
    render();
    $('presentationExit').focus();
  }

  function leavePresentation() {
    if (window.history.state && window.history.state.mementoPresentationReturn) {
      window.history.back();
      return;
    }
    C.view.value = 'editor';
    replaceUrlFromConfig();
    applyConfigToControls();
    render();
    $('present').focus();
  }
  bindControls();
  readUrl();
  replaceUrlFromConfig();
  applyConfigToControls();

  $('zoomOut').addEventListener('click', function () { commitFromControl('zoom', C.zoom.value - C.zoom.step); });
  $('zoomIn').addEventListener('click', function () { commitFromControl('zoom', C.zoom.value + C.zoom.step); });
  $('zoomFit').addEventListener('click', function () { commitFromControl('zoom', C.zoom.default); });
  $('present').addEventListener('click', showPresentation);
  $('presentationExit').addEventListener('click', leavePresentation);
  box.parentElement.addEventListener('scroll', scheduleGridSnap, { passive: true });
  window.addEventListener('scroll', scheduleGridSnap, { passive: true });
  if (window.ResizeObserver) {
    var previewResizeObserver = new ResizeObserver(scalePreview);
    previewResizeObserver.observe(box.parentElement);
  }
  var dprMedia = null;
  function watchDevicePixelRatio() {
    if (dprMedia && dprMedia.removeEventListener) dprMedia.removeEventListener('change', watchDevicePixelRatio);
    dprMedia = window.matchMedia('(resolution: ' + (window.devicePixelRatio || 1) + 'dppx)');
    if (dprMedia.addEventListener) dprMedia.addEventListener('change', watchDevicePixelRatio);
    scheduleGridSnap();
  }
  watchDevicePixelRatio();
  $('aboutLink').addEventListener('click', function (event) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
        typeof $('aboutDialog').showModal !== 'function') return;
    event.preventDefault();
    $('aboutDialog').showModal();
  });
  $('print').addEventListener('click', function () { window.print(); });
  window.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && C.view.value === 'presentation') leavePresentation();
    else if (event.key === 'Escape' && C.view.value === 'poster') commitFromControl('view', 'editor');
  });
  window.addEventListener('resize', function () { render(); });
  window.addEventListener('popstate', function () {
    var wasPresentation = C.view.value === 'presentation';
    readUrl();
    replaceUrlFromConfig();
    applyConfigToControls();
    render();
    if (wasPresentation && C.view.value !== 'presentation') $('present').focus();
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(render);
  if (window.matchMedia('print').addEventListener) window.matchMedia('print').addEventListener('change', render);
  render();
})();
