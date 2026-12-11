import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { afterEach, describe, expect, it, vi } from 'vitest';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const appSource = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const openDoms = [];

function loadApp(query = '') {
  const dom = new JSDOM(html, {
    url: `https://poster.test/${query}`,
    runScripts: 'outside-only',
    pretendToBeVisual: true
  });
  openDoms.push(dom);
  const { window } = dom;

  const media = query => ({
    matches: query === 'print' ? false : false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn()
  });
  window.matchMedia = vi.fn(media);
  window.requestAnimationFrame = vi.fn(() => 1);
  window.cancelAnimationFrame = vi.fn();
  window.HTMLCanvasElement.prototype.getContext = vi.fn(() => ({
    arc: vi.fn(),
    beginPath: vi.fn(),
    clip: vi.fn(),
    closePath: vi.fn(),
    drawImage: vi.fn(),
    fill: vi.fn(),
    fillRect: vi.fn(),
    lineTo: vi.fn(),
    moveTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    rect: vi.fn(),
    restore: vi.fn(),
    save: vi.fn(),
    stroke: vi.fn()
  }));
  Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true });

  window.eval(appSource);
  return dom;
}

function input(window, id, value, event = 'input') {
  const control = window.document.getElementById(id);
  if (control.type === 'checkbox') control.checked = value;
  else control.value = value;
  control.dispatchEvent(new window.Event(event, { bubbles: true }));
}

function currentParams(window) {
  return new URLSearchParams(window.location.search);
}

function posterSignature(window) {
  const document = window.document;
  return {
    title: document.getElementById('title').textContent,
    quote: document.getElementById('quote').textContent,
    author: document.getElementById('author').textContent,
    page: document.getElementById('pageRule').textContent,
    posterStyle: document.getElementById('poster').getAttribute('style'),
    grid: document.getElementById('grid').innerHTML,
    labels: document.getElementById('labels').getAttribute('style')
  };
}

function setPreviewViewport(window, width, height) {
  const preview = window.document.querySelector('.preview main');
  Object.defineProperty(preview, 'clientWidth', { configurable: true, value: width });
  Object.defineProperty(preview, 'clientHeight', { configurable: true, value: height });
  window.dispatchEvent(new window.Event('resize'));
}

function presentationScale(window) {
  const transform = window.document.getElementById('poster').style.transform;
  return Number(transform.match(/scale\(([^)]+)\)/)[1]);
}

afterEach(() => {
  for (const dom of openDoms.splice(0)) dom.window.close();
  vi.restoreAllMocks();
});

describe('URL-backed poster', () => {
  it('renders every representative setting from a complete URL', () => {
    const params = new URLSearchParams({
      age: '47',
      paper: 'A3',
      pagePadding: '11.5',
      titleFont: 'inter',
      quoteFont: 'playfair',
      quoteSize: '7.2',
      life: '91',
      spread: '0.42',
      size: '1.31',
      stroke: '0.19',
      shape: 'round',
      fill: 'hatch',
      midGap: '2.7',
      decGap: '2.2',
      weekLabels: '1',
      ageMarks: '0',
      markerSize: '2.9',
      titleText: 'Tempus + memoria & vita',
      quoteText: '“Act now” — 100% today!',
      authorText: 'Zoë + 李',
      zoom: '1.75',
      previewFrame: '0'
    });
    const { window } = loadApp(`?${params}`);
    const { document } = window;

    expect(document.getElementById('ageNum').value).toBe('47');
    expect(document.getElementById('paper').querySelector('[data-v="A3"]').getAttribute('aria-pressed')).toBe('true');
    expect(document.getElementById('titleFont').value).toBe('inter');
    expect(document.getElementById('quoteFont').value).toBe('playfair');
    expect(document.getElementById('quoteSize').value).toBe('7.2');
    expect(document.getElementById('life').value).toBe('91');
    expect(document.getElementById('spread').value).toBe('0.42');
    expect(document.getElementById('size').value).toBe('1.31');
    expect(document.getElementById('stroke').value).toBe('0.19');
    expect(document.getElementById('shape').querySelector('[data-v="round"]').getAttribute('aria-pressed')).toBe('true');
    expect(document.getElementById('fill').querySelector('[data-v="hatch"]').getAttribute('aria-pressed')).toBe('true');
    expect(document.getElementById('midGap').value).toBe('2.7');
    expect(document.getElementById('decGap').value).toBe('2.2');
    expect(document.getElementById('weekLabels').checked).toBe(true);
    expect(document.getElementById('ageMarks').checked).toBe(false);
    expect(document.getElementById('markerSize').value).toBe('2.9');
    expect(document.getElementById('title').textContent).toBe(params.get('titleText'));
    expect(document.getElementById('quote').textContent).toBe(`“${params.get('quoteText')}”`);
    expect(document.getElementById('author').textContent).toBe(params.get('authorText'));
    expect(document.getElementById('zoomLevel').textContent).toBe('175%');
    expect(document.getElementById('previewFrame').checked).toBe(false);
    expect(document.getElementById('poster').style.width).toBe('297mm');
    expect(document.getElementById('poster').style.height).toBe('420mm');
    expect(document.getElementById('pageRule').textContent).toContain('297mm 420mm');
    expect(document.querySelectorAll('#grid .c')).toHaveLength(91 * 52);
    expect(document.querySelectorAll('#grid .c.f.hatch.round')).toHaveLength(47 * 52);
    expect(document.querySelectorAll('#grid .age')).toHaveLength(0);
    expect(document.getElementById('labels').style.display).toBe('flex');
  });

  it('defaults missing/invalid values, clamps and snaps out-of-range values', () => {
    const query = '?paper=letter&pagePadding=-10&titleFont=comic-sans&quoteFont=nope' +
      '&quoteSize=huge&life=150&spread=-4&size=8&stroke=NaN&shape=triangle' +
      '&fill=stripes&midGap=99&decGap=bad&weekLabels=maybe&ageMarks=0' +
      '&markerSize=-2&zoom=9&previewFrame=invalid';
    const { window } = loadApp(query);
    const controls = window.document;

    expect(controls.getElementById('ageNum').value).toBe('30');
    expect(controls.getElementById('paper').querySelector('[data-v="A4"]').getAttribute('aria-pressed')).toBe('true');
    expect(controls.getElementById('pagePadding').value).toBe('0');
    expect(controls.getElementById('titleFont').value).toBe('cinzel');
    expect(controls.getElementById('quoteFont').value).toBe('cormorant');
    expect(controls.getElementById('quoteSize').value).toBe('4');
    expect(controls.getElementById('life').value).toBe('100');
    expect(controls.getElementById('spread').value).toBe('0.1');
    expect(controls.getElementById('size').value).toBe('1.6');
    expect(controls.getElementById('stroke').value).toBe('0.17');
    expect(controls.getElementById('shape').querySelector('[data-v="square"]').getAttribute('aria-pressed')).toBe('true');
    expect(controls.getElementById('fill').querySelector('[data-v="solid"]').getAttribute('aria-pressed')).toBe('true');
    expect(controls.getElementById('midGap').value).toBe('4');
    expect(controls.getElementById('decGap').value).toBe('1');
    expect(controls.getElementById('weekLabels').checked).toBe(false);
    expect(controls.getElementById('ageMarks').checked).toBe(false);
    expect(controls.getElementById('markerSize').value).toBe('1');
    expect(controls.getElementById('zoomLevel').textContent).toBe('400%');
    expect(controls.getElementById('previewFrame').checked).toBe(true);
  });

  it('loads a direct poster-only view without discarding preview settings', () => {
    const { window } = loadApp('?age=35&life=90&view=poster&zoom=1.5&previewFrame=1');
    const { document } = window;

    expect(document.body.classList.contains('poster-view')).toBe(true);
    expect(document.body.classList.contains('editor-view')).toBe(false);
    expect(document.getElementById('zoomLevel').textContent).toBe('150%');
    expect(document.getElementById('previewFrame').checked).toBe(true);
    expect(document.getElementById('sheetBox').classList.contains('framed')).toBe(true);
    expect(currentParams(window).get('view')).toBe('poster');
  });

  it('keeps poster-only rendering portrait, paper-sized, and independent of presentation cells', () => {
    const { window } = loadApp('?age=35&life=90&paper=A3&view=poster');
    const { document } = window;
    const poster = document.getElementById('poster');

    setPreviewViewport(window, 1920, 1080);

    expect(poster.style.width).toBe('297mm');
    expect(poster.style.height).toBe('420mm');
    expect(poster.style.transform).not.toBe('scale(1)');
    expect(document.querySelectorAll('#grid .c')).toHaveLength(90 * 52);
    expect(document.querySelectorAll('#grid .c.f')).toHaveLength(35 * 52);
    expect(document.querySelectorAll('#presentationGrid .pcell')).toHaveLength(90 * 52);
    expect(document.getElementById('sheetBox').style.width).not.toContain('mm');
  });

  it('returns from poster view to editor view with Escape', () => {
    const { window } = loadApp('?age=35&view=poster');

    window.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape' }));

    expect(currentParams(window).get('view')).toBe('editor');
    expect(window.document.body.classList.contains('poster-view')).toBe(false);
    expect(window.document.body.classList.contains('editor-view')).toBe(true);
  });

  it('restores poster and editor view on popstate', async () => {
    const { window } = loadApp('?age=35&view=poster');
    const restored = new Promise(resolve => window.addEventListener('popstate', resolve, { once: true }));

    window.history.pushState(null, '', '?age=35&view=editor');
    window.history.back();
    await restored;
    expect(window.document.body.classList.contains('poster-view')).toBe(true);
    expect(currentParams(window).get('view')).toBe('poster');

    const forwarded = new Promise(resolve => window.addEventListener('popstate', resolve, { once: true }));
    window.history.forward();
    await forwarded;
    expect(window.document.body.classList.contains('editor-view')).toBe(true);
    expect(currentParams(window).get('view')).toBe('editor');
  });

  it('round-trips encoded and empty poster text without substituting defaults', () => {
    const params = new URLSearchParams({
      titleText: 'A+B & C% / 日本語',
      quoteText: '',
      authorText: '—'
    });
    const { window } = loadApp(`?${params}`);
    const document = window.document;

    expect(document.getElementById('titleText').value).toBe('A+B & C% / 日本語');
    expect(document.getElementById('title').textContent).toBe('A+B & C% / 日本語');
    expect(document.getElementById('quoteText').value).toBe('');
    expect(document.getElementById('quote').textContent).toBe('');
    expect(document.getElementById('author').textContent).toBe('—');
    expect(currentParams(window).get('titleText')).toBe('A+B & C% / 日本語');
    expect(currentParams(window).get('quoteText')).toBe('');
  });

  it('serializes UI changes with replaceState, including zoom and frame, without navigating', () => {
    const { window } = loadApp('?age=20&zoom=1&previewFrame=1#poster');
    const { history } = window;
    const replace = vi.spyOn(history, 'replaceState');
    const push = vi.spyOn(history, 'pushState');
    const originalPath = window.location.pathname;
    const originalHash = window.location.hash;

    input(window, 'ageNum', '42');
    input(window, 'ageNum', '');
    expect(window.document.getElementById('ageNum').value).toBe('');
    expect(currentParams(window).get('age')).toBe('42');
    input(window, 'ageNum', '42');
    window.document.getElementById('zoomIn').click();
    input(window, 'previewFrame', false);
    window.document.getElementById('paper').querySelector('[data-v="A2"]').click();

    expect(replace).toHaveBeenCalledTimes(4);
    expect(push).not.toHaveBeenCalled();
    expect(window.location.pathname).toBe(originalPath);
    expect(window.location.hash).toBe(originalHash);
    expect(currentParams(window).get('age')).toBe('42');
    expect(currentParams(window).get('zoom')).toBe('1.25');
    expect(currentParams(window).get('previewFrame')).toBe('0');
    expect(currentParams(window).get('paper')).toBe('A2');
    expect(window.document.getElementById('age').value).toBe('42');
  });

  it('reports an error if the settings URL cannot be updated', () => {
    const { window } = loadApp('?age=20');
    const replace = vi.spyOn(window.history, 'replaceState').mockImplementation(() => {
      throw new Error('URL update blocked');
    });

    input(window, 'ageNum', '42');
    expect(window.document.getElementById('urlStatus').textContent)
      .toBe('This browser could not update the settings URL.');
    replace.mockRestore();
    input(window, 'ageNum', '42');
    expect(window.document.getElementById('urlStatus').textContent).toBe('');
  });

  it('restores controls and rendering when history moves back to an earlier URL', async () => {
    const { window } = loadApp('?age=23&paper=A4&titleText=Earlier');
    const restored = new Promise(resolve => window.addEventListener('popstate', resolve, { once: true }));

    window.history.pushState(null, '', '?age=71&paper=A2&titleText=Later');
    window.history.back();
    await restored;

    expect(window.document.getElementById('ageNum').value).toBe('23');
    expect(window.document.getElementById('paper').querySelector('[data-v="A4"]').getAttribute('aria-pressed')).toBe('true');
    expect(window.document.getElementById('title').textContent).toBe('Earlier');
    expect(window.document.querySelectorAll('#grid .c.f')).toHaveLength(23 * 52);

    const forwarded = new Promise(resolve => window.addEventListener('popstate', resolve, { once: true }));
    window.history.forward();
    await forwarded;
    expect(window.document.getElementById('ageNum').value).toBe('71');
    expect(window.document.getElementById('title').textContent).toBe('Later');
  });

  it('renders the same configuration stably after repeated resizes', () => {
    const { window } = loadApp('?age=36&life=83&paper=A2&shape=round&fill=dot&weekLabels=1');
    const before = posterSignature(window);

    window.dispatchEvent(new window.Event('resize'));
    window.dispatchEvent(new window.Event('resize'));

    expect(posterSignature(window)).toEqual(before);
    expect(window.document.querySelectorAll('#grid .row')).toHaveLength(83);
    expect(window.document.querySelectorAll('#grid .c')).toHaveLength(83 * 52);
  });

  it('draws every printable cell with the same square vector dimensions', () => {
    const { window } = loadApp('?age=2&life=40&shape=round&fill=dot&weekLabels=1');
    const vector = window.document.querySelector('.grid-vector');
    const [fills, dots, outlines] = vector.querySelectorAll(':scope > path');
    const cells = outlines.getAttribute('d').split('M ').slice(1);
    expect(cells).toHaveLength(40 * 52);
    const coordinates = cells.map(cell => cell.match(/^([^ ]+) ([^ ]+) (.*)$/));
    const shape = coordinates[0][3].trim();
    expect(shape).toContain(' q ');
    expect(coordinates.every(cell => cell[3].trim() === shape)).toBe(true);
    expect(fills.getAttribute('d')).toBe('');
    expect(dots.getAttribute('d').split('M ')).toHaveLength(2 * 52 + 1);
    const cellX = col => Number(coordinates[col][1]);
    expect(cellX(26) - cellX(25)).toBeGreaterThan(cellX(1) - cellX(0));
    const rowY = row => Number(coordinates[row * 52][2]);
    expect(rowY(10) - rowY(9)).toBeGreaterThan(rowY(1) - rowY(0));
    expect(vector.style.top).not.toBe('0mm');
  });
});

describe('presentation view', () => {
  it('is discoverable from the editor and always frames the poster without changing editor preferences', () => {
    const { window } = loadApp('?age=42&zoom=1.75&previewFrame=0&view=editor');
    const { document } = window;
    const present = document.getElementById('present');

    expect(present.hidden).toBe(false);
    expect(present.textContent).toContain('Present full screen');
    present.click();

    expect(document.body.classList.contains('presentation-view')).toBe(true);
    expect(document.getElementById('sheetBox').classList.contains('framed')).toBe(true);
    expect(document.getElementById('previewFrame').checked).toBe(false);
    expect(currentParams(window).get('previewFrame')).toBe('0');
    expect(currentParams(window).get('zoom')).toBe('1.75');
    expect(currentParams(window).get('view')).toBe('presentation');
    expect(document.activeElement).toBe(document.getElementById('presentationExit'));
  });

  it('fills a desktop viewport with a responsive landscape frame and ignores editor zoom', () => {
    const { window } = loadApp('?paper=A4&zoom=4&previewFrame=0&view=presentation');
    const box = window.document.getElementById('sheetBox');
    const poster = window.document.getElementById('poster');

    setPreviewViewport(window, 1920, 1080);
    expect(parseFloat(box.style.width) / 1920).toBeGreaterThanOrEqual(0.9);
    expect(parseFloat(box.style.height) / 1080).toBeGreaterThanOrEqual(0.85);
    expect(parseFloat(box.style.width) / parseFloat(box.style.height)).toBeGreaterThan(1.5);
    expect(poster.style.transform).toBe('scale(1)');
    expect(poster.classList.contains('presentation-landscape')).toBe(true);
    expect(currentParams(window).get('zoom')).toBe('4');
    expect(currentParams(window).get('previewFrame')).toBe('0');
  });

  it('reflows every custom lifespan week into two chronological panels on desktop and mobile', () => {
    const { window } = loadApp('?age=73&life=91&shape=round&fill=dot&ageMarks=1&view=presentation');
    const { document } = window;

    setPreviewViewport(window, 1920, 1080);
    expect(document.querySelectorAll('#presentationGrid .presentation-block')).toHaveLength(2);
    expect(document.querySelectorAll('#presentationGrid .pcell')).toHaveLength(91 * 52);
    expect(document.querySelectorAll('#presentationGrid .pcell.f.dot.round')).toHaveLength(73 * 52);
    expect(document.querySelector('#presentationGrid .presentation-block-heading').textContent).toContain('Years 01–46');
    expect(document.querySelectorAll('#presentationGrid .presentation-age')).toHaveLength(18);
    expect(document.querySelectorAll('#presentationGrid .presentation-axis')).toHaveLength(2);

    setPreviewViewport(window, 390, 844);
    expect(document.getElementById('poster').classList.contains('presentation-landscape')).toBe(false);
    expect(document.getElementById('presentationGrid').style.gridTemplateColumns).toBe('1fr');
    expect(document.querySelectorAll('#presentationGrid .pcell')).toHaveLength(91 * 52);
  });

  it('uses measured panel and quote heights and permits vertical overflow on short portrait screens', () => {
    const { window } = loadApp('?age=35&life=90&view=presentation&quoteText=' + encodeURIComponent('A custom quote '.repeat(30)));
    const { document } = window;

    setPreviewViewport(window, 375, 667);
    Object.defineProperty(window.HTMLElement.prototype, 'offsetHeight', {
      configurable: true,
      get() {
        if (this.id === 'head') return 48;
        if (this.id === 'foot') return 180;
        if (this.classList.contains('presentation-block-heading')) return 24;
        if (this.classList.contains('presentation-axis')) return 16;
        if (this.classList.contains('presentation-years')) return 270;
        return 0;
      }
    });
    window.dispatchEvent(new window.Event('resize'));

    const box = document.getElementById('sheetBox');
    const poster = document.getElementById('poster');
    expect(parseFloat(poster.style.height)).toBeGreaterThan(667);
    expect(parseFloat(box.style.height)).toBeGreaterThan(667);
    expect(document.getElementById('presentationGrid').style.gridTemplateRows).toBe('repeat(2, max-content)');
    expect(parseFloat(poster.style.paddingTop)).toBeGreaterThanOrEqual(45);
    expect(document.querySelectorAll('#presentationGrid .pcell')).toHaveLength(90 * 52);
  });

  it('keeps mobile presentation sections in natural document flow with square cells', () => {
    const { window } = loadApp('?age=35&life=90&view=presentation');
    const { document } = window;

    setPreviewViewport(window, 390, 844);

    const poster = document.getElementById('poster');
    expect(poster.classList.contains('presentation-landscape')).toBe(false);
    expect(document.getElementById('presentationGrid').style.gridTemplateRows).toBe('repeat(2, max-content)');
    expect(parseFloat(poster.style.getPropertyValue('--presentation-cell'))).toBeGreaterThanOrEqual(3);
    expect(poster.style.overflow).toBe('');
  });

  it('restores the original poster dimensions and screen settings after presentation', async () => {
    const { window } = loadApp('?age=24&life=72&paper=A2&zoom=1.5&previewFrame=0&view=editor');
    const { document } = window;
    document.getElementById('present').click();
    setPreviewViewport(window, 1920, 1080);
    expect(document.getElementById('poster').style.width).not.toBe('420mm');

    const restored = new Promise(resolve => window.addEventListener('popstate', resolve, { once: true }));
    document.getElementById('presentationExit').click();
    await restored;

    expect(document.body.classList.contains('editor-view')).toBe(true);
    expect(document.getElementById('poster').style.width).toBe('420mm');
    expect(document.getElementById('poster').style.height).toBe('594mm');
    expect(document.getElementById('zoomLevel').textContent).toBe('150%');
    expect(document.getElementById('previewFrame').checked).toBe(false);
    expect(document.getElementById('sheetBox').classList.contains('framed')).toBe(false);
  });

  it('clears presentation-only inline layout state after leaving a direct presentation view', () => {
    const { window } = loadApp('?age=35&life=90&view=presentation');
    const { document } = window;

    setPreviewViewport(window, 1920, 1440);
    expect(document.getElementById('poster').style.minHeight).not.toBe('');
    expect(document.getElementById('sheetBox').style.margin).not.toBe('');

    document.getElementById('presentationExit').click();

    expect(document.body.classList.contains('editor-view')).toBe(true);
    expect(document.getElementById('poster').style.height).toBe('297mm');
    expect(document.getElementById('poster').style.minHeight).toBe('');
    expect(document.getElementById('sheetBox').style.margin).toBe('');
    expect(document.getElementById('poster').classList.contains('presentation-landscape')).toBe(false);
    expect(document.getElementById('presentationGrid').style.gridTemplateRows).toBe('');
  });

  it('clears presentation-only inline layout state when printing', () => {
    const { window } = loadApp('?age=35&life=90&paper=A4&view=presentation');
    const { document } = window;
    const media = window.matchMedia;
    setPreviewViewport(window, 1920, 1440);
    expect(document.getElementById('poster').style.minHeight).not.toBe('');

    media.mockImplementation(query => ({
      matches: query === 'print',
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn()
    }));
    window.dispatchEvent(new window.Event('resize'));

    expect(document.getElementById('poster').style.height).toBe('297mm');
    expect(document.getElementById('poster').style.minHeight).toBe('');
    expect(document.getElementById('sheetBox').style.margin).toBe('');
    expect(parseFloat(document.getElementById('sheetBox').style.width)).toBeCloseTo(210 * 96 / 25.4, 3);
  });

  it('uses history to restore the editor and its state after exiting with Escape', async () => {
    const { window } = loadApp('?age=61&paper=A3&zoom=1.5&previewFrame=0&view=editor');
    const { document } = window;
    document.getElementById('present').click();

    const restored = new Promise(resolve => window.addEventListener('popstate', resolve, { once: true }));
    window.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape' }));
    await restored;

    expect(currentParams(window).get('view')).toBe('editor');
    expect(document.getElementById('ageNum').value).toBe('61');
    expect(document.getElementById('zoomLevel').textContent).toBe('150%');
    expect(document.getElementById('previewFrame').checked).toBe(false);
    expect(document.getElementById('sheetBox').classList.contains('framed')).toBe(false);
    expect(document.activeElement).toBe(document.getElementById('present'));
  });

  it('leaves a direct presentation URL without discarding poster settings', () => {
    const { window } = loadApp('?age=29&paper=A2&zoom=2&previewFrame=1&view=presentation');
    const { document } = window;

    window.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape' }));

    expect(currentParams(window).get('view')).toBe('editor');
    expect(document.getElementById('ageNum').value).toBe('29');
    expect(document.getElementById('paper').querySelector('[data-v="A2"]').getAttribute('aria-pressed')).toBe('true');
    expect(document.getElementById('zoomLevel').textContent).toBe('200%');
    expect(document.getElementById('previewFrame').checked).toBe(true);
  });
});
