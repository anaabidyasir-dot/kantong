'use strict';

function onDialogEnd(content, cleanup) {
  const dialog = $('#dq');
  function closed() {
    if (dialog.open && content.isConnected) return;
    dialog.removeEventListener('close', closed);
    cleanup();
  }
  dialog.addEventListener('close', closed);
}

function toolButton(label, onClick, className = 'btn ghost') {
  return h('button', {type: 'button', class: className, onclick: onClick}, label);
}

function calculator(amt) {
  const display = h('output', {'aria-live': 'polite'}, '0');
  let current = '0', left = null, operator = '', replace = true;
  function resolve() {
    if (!operator) return Number(current);
    const right = Number(current);
    const operations = {'+': () => left + right, '−': () => left - right,
      '×': () => left * right, '÷': () => left / right};
    return operations[operator]();
  }
  function press(key) {
    if (key === 'C') { current = '0'; left = null; operator = ''; replace = true; }
    else if (key === '⌫') { current = current.slice(0,-1) || '0'; replace = false; }
    else if (/^\d$/.test(key)) {
      if (replace || current === '0') current = key;
      else if (current.length < 13) current += key;
      replace = false;
    } else {
      const value = replace && operator ? left : resolve();
      if (!Number.isFinite(value) || Math.abs(value) > 1e12) {
        press('C'); display.textContent = 'Hasil di luar batas'; return;
      }
      current = String(Number(value.toFixed(6)));
      left = value; operator = key === '=' ? '' : key; replace = true;
    }
    display.textContent = Number(current).toLocaleString('id-ID', {maximumFractionDigits: 6}) + (replace && operator ? ' ' + operator : '');
  }
  const keys = ['7','8','9','÷','4','5','6','×','1','2','3','−','C','0','⌫','+','='];
  const panel = h('details', {class: 'tx-tool'}, h('summary', {}, ic('M5 2h14v20H5z|M8 6h8|M8 11h1|M14 11h1|M8 16h1|M14 16h1'), 'Kalkulator'),
    h('div', {class:'tool-body'}, display, h('div', {class:'calc-keys'}, keys.map(k => toolButton(k, () => press(k), 'chip'))),
      toolButton('Pakai nominal', () => {
        const result = Math.round(replace && operator ? left : resolve());
        if (!Number.isSafeInteger(result) || result <= 0 || result > 1e12) return toast('Hasil harus antara Rp1 dan Rp1 triliun.', 'error');
        amt.value = result; amt.dispatchEvent(new Event('input')); panel.open = false; amt.focus();
      })));
  return panel;
}

async function receiptMime(file) {
  if (!file.size || file.size > 4194304) throw Error('Pilih file maksimal 4 MB.');
  const bytes = new Uint8Array(await file.slice(0,8).arrayBuffer());
  const starts = signature => signature.every((v,i) => bytes[i] === v);
  if (starts([255,216,255])) return 'image/jpeg';
  if (starts([137,80,78,71,13,10,26,10])) return 'image/png';
  if (starts([37,80,68,70,45])) return 'application/pdf';
  throw Error('Gunakan file JPG, PNG, atau PDF.');
}

function receiptPicker(amt, existing) {
  const status = h('p', {class:'receipt-status', role:'status'});
  const choose = h('input', {type:'file', accept:'image/jpeg,image/png,application/pdf,.jpg,.jpeg,.png,.pdf', hidden:''});
  const capture = h('input', {type:'file', accept:'image/*', capture:'environment', hidden:''});
  const camera = h('div', {class:'camera-preview'});
  const owner = window.KANTONG_CURRENT_USER?.id;
  let file = null, scan, stream, revision = 0, pending = false, receiptId;
  const live = () => panel.isConnected && $('#dq').open && window.KANTONG_CURRENT_USER?.id === owner;
  amt.addEventListener('input', () => revision++);
  function stopCamera() {
    stream?.getTracks().forEach(track => track.stop()); stream = null; camera.replaceChildren();
  }
  function stopScan() { scan?.abort(); }
  async function select(candidate) {
    stopScan();
    const controller = scan = new AbortController();
    const initial = revision;
    pending = true;
    let timeout, validated = false;
    file = null; receiptId = null;
    status.textContent = 'Memeriksa file…';
    try {
      const mime = await receiptMime(candidate);
      if (!live() || controller.signal.aborted) return;
      validated = true;
      file = candidate.slice(0,candidate.size,mime); receiptId = crypto.randomUUID();
      status.textContent = candidate.name + ' · Membaca total…';
      const {readTotal} = await import('./receipt-reader.mjs');
      const total = await Promise.race([readTotal(file, controller.signal), new Promise((_,reject) => {
        timeout = setTimeout(() => reject(Error('timeout')), 35000);
      })]);
      if (!live() || controller.signal.aborted) return;
      if (total && revision === initial) amt.value = total;
      status.textContent = candidate.name + (total && revision === initial ? ' · Periksa nominal hasil baca.' : ' · Periksa atau isi nominal sendiri.');
      toast(total ? 'Struk siap dilampirkan.' : 'Total belum terbaca. Isi nominal sendiri.', total ? 'success' : 'info');
    } catch (error) {
      if (!live() || controller.signal.aborted) return;
      if (validated) {
        status.textContent = candidate.name + ' · Isi nominal sendiri.';
        toast('Struk siap dilampirkan. Total belum terbaca.');
      } else {
        status.textContent = error.message || 'File gagal dibaca.';
        toast(status.textContent, 'error');
      }
    } finally {
      clearTimeout(timeout);
      if (scan === controller) { pending = false; controller.abort(); }
    }
  }
  [choose,capture].forEach(input => input.addEventListener('change', () => {
    const picked = input.files[0]; input.value = ''; if (picked) select(picked);
  }));
  async function takePhoto() {
    if (matchMedia('(pointer: coarse)').matches || !navigator.mediaDevices?.getUserMedia) return capture.click();
    stopCamera();
    try {
      const feed = await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false});
      if (!live() || !panel.open) { feed.getTracks().forEach(t => t.stop()); return; }
      stopCamera(); stream = feed;
      const video = h('video', {autoplay:'', playsinline:'', muted:''}); video.srcObject = feed;
      camera.replaceChildren(video, toolButton('Ambil foto', () => {
        if (!video.videoWidth) return;
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth; canvas.height = video.videoHeight;
        canvas.getContext('2d').drawImage(video,0,0); stopCamera();
        canvas.toBlob(blob => {if (blob && live()) select(new File([blob],'Foto struk.jpg',{type:'image/jpeg'}));}, 'image/jpeg', .88);
      }), toolButton('Tutup kamera', stopCamera));
    } catch { if (live()) toast('Kamera belum tersedia. Izinkan akses kamera atau pilih file.', 'error'); }
  }
  const panel = h('details', {class:'tx-tool'}, h('summary',{},ic('M5 3l2 1 2-1 3 1 3-1 2 1 2-1v18l-3-2-4 2-4-2-3 2z|M8 8h8|M8 12h6'), existing?.receipt ? 'Ganti struk' : 'Tambah struk'),
    h('div',{class:'tool-body'}, h('div',{class:'receipt-actions'},toolButton('Kamera',takePhoto),toolButton('Pilih file',() => choose.click())),
      h('small',{},'JPG, PNG, atau PDF · Maks. 4 MB'), choose,capture,camera,status,
      toolButton('Batalkan pilihan', () => {stopScan(); pending=false; file=null; receiptId=null; status.textContent=''; panel.open=false;})));
  panel.addEventListener('toggle', () => {if (!panel.open) stopCamera();});
  onDialogEnd(panel, () => {stopCamera();stopScan();});
  return {panel, get file(){return file;}, get id(){return receiptId;}, get pending(){return pending;}};
}

async function loadReceiptBlob(client, owner, transaction) {
  const storage = window.KantongReceiptStorage;
  if (transaction.receiptMime && storage) {
    const path = storage.pathFor(owner, transaction.receipt, transaction.receiptMime);
    const {data, error} = await client.storage.from(storage.bucket).download(path);
    if (!error && data) return {blob: data, mime: transaction.receiptMime};
  }

  // Backward compatibility: read old bytea rows until they have been migrated.
  const {data, error} = await client.from('receipts').select('mime,body')
    .eq('owner_id', owner).eq('id', transaction.receipt).single();
  if (error) throw error;
  const raw = String(data.body || '');
  const hex = raw.charCodeAt(0) === 92 && raw[1] === 'x' ? raw.slice(2) : raw;
  if (!/^(?:[0-9a-f]{2})+$/i.test(hex)) throw new Error('Isi struk lama tidak valid.');
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return {blob: new Blob([bytes], {type: data.mime}), mime: data.mime};
}

async function viewReceipt(t) {
  const owner = window.KANTONG_CURRENT_USER?.id;
  const dialog = $('#dq'), body = h('div',{class:'receipt-view',role:'status'},'Membuka struk…');
  const close = toolButton('Tutup', () => dialog.close());
  dialog.replaceChildren(h('h2',{id:'dialog-title'},'Struk transaksi'),body,close);
  dialog.setAttribute('aria-labelledby','dialog-title'); dialog.showModal();
  const live = () => body.isConnected && dialog.open && owner === window.KANTONG_CURRENT_USER?.id;
  let url, pdf;
  onDialogEnd(body, () => {if(url) URL.revokeObjectURL(url); pdf?.destroy();});
  try {
    const {blob, mime} = await loadReceiptBlob(window.KantongCloud.client, owner, t);
    if (!live()) return;
    url = URL.createObjectURL(blob);
    const download = h('a',{href:url,download:'struk-'+t.date+'.'+({'image/jpeg':'jpg','image/png':'png','application/pdf':'pdf'}[mime])},'Unduh struk');
    body.replaceChildren(download);
    if (mime !== 'application/pdf') { body.prepend(h('img',{src:url,alt:'Struk '+t.cat})); return; }
    const {openPdf,paintPage} = await import('./receipt-reader.mjs');
    pdf = await openPdf(blob);
    if (!live()) {await pdf.destroy();return;}
    let n = 1;
    const picture = h('div',{}), counter = h('span',{});
    const prev = toolButton('Sebelumnya',()=>show(n-1)), next = toolButton('Berikutnya',()=>show(n+1));
    body.prepend(picture,h('div',{class:'receipt-actions'},prev,counter,next));
    async function show(page) {
      prev.disabled = next.disabled = true;
      try {
        picture.replaceChildren(await paintPage(await pdf.getPage(page)));
        n = page; counter.textContent = n+' / '+pdf.numPages;
        prev.disabled = n === 1; next.disabled = n === pdf.numPages;
      } catch { picture.textContent = 'Pratinjau gagal. Gunakan Unduh struk.'; }
    }
    await show(1);
  } catch {
    if (!live()) return;
    const download = body.querySelector('a[download]');
    body.replaceChildren(h('p',{}, download ? 'Pratinjau gagal. Kamu masih bisa mengunduh struk.' : 'Struk gagal dibuka. Periksa koneksi lalu coba lagi.'));
    if (download) body.append(download);
  }
}
