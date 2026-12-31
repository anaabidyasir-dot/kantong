(() => {
  'use strict';

  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const EXTENSIONS = Object.freeze({
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'application/pdf': 'pdf'
  });

  function pathFor(ownerId, receiptId, mime) {
    const extension = EXTENSIONS[mime];
    if (!UUID.test(String(ownerId || '')) || !UUID.test(String(receiptId || '')) || !extension) {
      throw new Error('Referensi struk tidak valid.');
    }
    return String(ownerId).toLowerCase() + '/' + String(receiptId).toLowerCase() + '.' + extension;
  }

  window.KantongReceiptStorage = Object.freeze({
    bucket: 'receipts',
    maxFileSize: 4194304,
    pathFor
  });
})();
