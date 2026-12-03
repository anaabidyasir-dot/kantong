const assets = new URL('../vendor/receipt/', import.meta.url);
const asset = name => new URL(name, assets).href;

export function receiptTotal(text) {
  const candidates = [];
  const lines = text.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  for (const [index, line] of lines.entries()) {
    const label = line.match(/^(?:(grand\s*total|total\s+(?:akhir|bayar|belanja|tagihan|pembayaran)|jumlah\s+(?:bayar|tagihan)|amount\s+due|total\s+due)|(total))\b\s*[:=\-]?\s*/i);
    if (!label) continue;
    const value = line.slice(label[0].length) || lines[index + 1] || '';
    const match = value.match(/^(?:rp\.?\s*|idr\s*)?(\d[\d.,]*)(?:\s*(?:idr|rp))?$/i);
    if (!match) continue;
    const raw = match[1].replace(/[.,]00$/, '');
    if (!/^(?:\d+|\d{1,3}([.,])\d{3}(?:\1\d{3})*)$/.test(raw)) continue;
    const amount = Number(raw.replace(/[.,]/g, ''));
    if (amount > 0 && amount <= 1e12) candidates.push({amount, rank: label[1] ? 2 : 1});
  }
  const best = Math.max(...candidates.map(c => c.rank));
  const totals = new Set(candidates.filter(c => c.rank === best).map(c => c.amount));
  return totals.size === 1 ? [...totals][0] : null;
}

async function recognize(image, signal) {
  const {default: tess} = await import(asset('tesseract.esm.min.js'));
  signal.throwIfAborted();
  const worker = await tess.createWorker('eng', 1, {
    workerPath: asset('worker.min.js'), corePath: asset('tesseract-core-lstm.js'),
    workerBlobURL: false, langPath: assets.href, errorHandler: () => {}
  });
  const stop = () => worker.terminate();
  signal.addEventListener('abort', stop, {once: true});
  try {
    signal.throwIfAborted();
    return receiptTotal((await worker.recognize(image)).data.text);
  } finally {
    signal.removeEventListener('abort', stop);
    await worker.terminate();
  }
}

export async function openPdf(file) {
  const pdf = await import(asset('pdf.min.mjs'));
  pdf.GlobalWorkerOptions.workerSrc = asset('pdf.worker.min.mjs');
  return pdf.getDocument({data: await file.arrayBuffer(), isEvalSupported: false,
    useSystemFonts: true, isOffscreenCanvasSupported: false, maxImageSize: 16000000}).promise;
}

export async function paintPage(page) {
  const base = page.getViewport({scale: 1});
  const viewport = page.getViewport({scale: Math.min(2.5, 2000 / Math.max(base.width, base.height))});
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  await page.render({canvas, viewport}).promise;
  return canvas;
}

export async function readTotal(file, signal) {
  if (file.type !== 'application/pdf') return recognize(file, signal);
  const pdf = await openPdf(file);
  try {
    // Read the final page first, where purchase totals usually appear.
    for (const n of [...new Set([pdf.numPages, 1])]) {
      signal.throwIfAborted();
      const page = await pdf.getPage(n);
      const {items} = await page.getTextContent();
      const text = items.map(item => (item.str || '') + (item.hasEOL ? '\n' : ' ')).join('');
      const total = receiptTotal(text) || await recognize(await paintPage(page), signal);
      if (total) return total;
    }
    return null;
  } finally { await pdf.destroy(); }
}
