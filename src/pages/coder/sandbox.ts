import chu from '@fontsource-variable/momo-trust-sans/files/momo-trust-sans-latin-wght-normal.woff2?inline';
import chuViet from '@fontsource-variable/momo-trust-sans/files/momo-trust-sans-vietnamese-wght-normal.woff2?inline';
import type { Files, Report } from './tho';

/*
 * Chạy mã của dự án thật, trong khung cách ly: không đọc được trang này, không có cookie.
 * Trang xem thử và test đều chạy từ đúng các tệp đang có, nên hoàn lại một chỗ sửa là thấy ngay.
 */

const FONTS = `@font-face{font-family:'Momo Trust Sans';font-weight:100 900;src:url(${chu})}
@font-face{font-family:'Momo Trust Sans';font-weight:100 900;src:url(${chuViet});unicode-range:U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB}`;

/** Báo lỗi ra ngoài, và cho phép chọn một phần tử trên trang. */
const BRIDGE = `(() => {
  const tell = (data) => parent.postMessage({ tho: true, ...data }, '*');
  addEventListener('error', (event) => tell({ error: event.message }));
  let on = false;
  let last;
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;z-index:9999;box-sizing:border-box;pointer-events:none;border:1.5px solid #2438c4;border-radius:4px;display:none';
  const hide = () => { box.style.display = 'none'; last = undefined; };
  addEventListener('message', (event) => {
    if (event.source !== parent || typeof event.data?.pick !== 'boolean') return;
    on = event.data.pick;
    document.documentElement.style.cursor = on ? 'crosshair' : '';
    if (!on) hide();
  });
  addEventListener('pointermove', (event) => {
    if (!on || event.target === last || !(event.target instanceof Element)) return;
    last = event.target;
    document.body.append(box);
    const at = last.getBoundingClientRect();
    Object.assign(box.style, { display: 'block', left: at.left - 3 + 'px', top: at.top - 3 + 'px', width: at.width + 6 + 'px', height: at.height + 6 + 'px' });
  });
  addEventListener('click', (event) => {
    if (!on) return;
    event.preventDefault();
    event.stopPropagation();
    const it = event.target;
    const name = it.localName + (it.id ? '#' + it.id : it.classList.length ? '.' + it.classList[0] : '');
    tell({ picked: name, words: (it.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 40) });
  }, true);
  addEventListener('keydown', (event) => { if (on && event.key === 'Escape') tell({ picked: '' }); });
})()`;

const inScript = (code: string) => code.replaceAll('</script', '<\\/script');

/** Ghép các tệp thành một trang HTML đứng riêng được. */
export function buildPage(files: Files) {
  const page = files['index.html'];
  if (page === undefined) return;
  return page
    .replace(/<link rel="stylesheet" href="([^"]+)"[^>]*>/g, (_, path) => `<style>${files[path] ?? ''}</style>`)
    .replace(/<script src="([^"]+)"><\/script>/g, (_, path) => `<script>${inScript(files[path] ?? '')}</script>`)
    .replace(/<head>/, () => `<head><style>${FONTS}</style><script>${BRIDGE}</script>`);
}

const HARNESS = `const passed = [], failed = [];
function test(name, run) {
  try { run(); passed.push(name); } catch (error) { failed.push({ name, why: error.message }); }
}
function equal(got, want) {
  const [a, b] = [got, want].map((one) => JSON.stringify(one));
  if (a !== b) throw new Error('nhận được ' + a + ', cần ' + b);
}`;

/** Chạy các tệp *.test.js cùng tệp mà chúng thử. Quá ba giây thì dừng. */
export function runTests(files: Files): Promise<Report> {
  const tests = Object.keys(files).filter((path) => path.endsWith('.test.js'));
  const code = [HARNESS];
  for (const path of tests) code.push(files[path.replace('.test.js', '.js')] ?? '', files[path]);
  code.push('postMessage({ passed, failed });');

  const frame = document.createElement('iframe');
  frame.sandbox.add('allow-scripts');
  frame.hidden = true;
  // Test chạy trong worker nằm trong khung cách ly, nên vòng lặp vô tận cũng không treo trang
  frame.srcdoc = `<script>
    const code = ${inScript(JSON.stringify(code.join('\n')))};
    const worker = new Worker(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })));
    worker.onmessage = (event) => parent.postMessage(event.data, '*');
    worker.onerror = (event) => parent.postMessage({ passed: [], failed: [{ name: 'Không chạy được', why: event.message }] }, '*');
  </script>`;

  return new Promise((done) => {
    const finish = (report: Report) => {
      clearTimeout(timer);
      removeEventListener('message', hear);
      frame.remove();
      done(report);
    };
    const hear = (event: MessageEvent) => {
      if (event.source === frame.contentWindow) finish(event.data as Report);
    };
    const timer = setTimeout(
      () => finish({ passed: [], failed: [{ name: 'Không chạy xong', why: 'quá 3 giây' }] }),
      3000,
    );
    addEventListener('message', hear);
    document.body.append(frame);
  });
}
