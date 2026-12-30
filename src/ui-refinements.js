'use strict';

// The transaction menu uses exchange arrows so it is visually distinct from Rincian.
IC.transaksi = 'M16 3l5 5-5 5|M21 8H9|M8 21l-5-5 5-5|M3 16h12';

function syncAddButtonLabels() {
  const navButton = $('#nav .nav-add');
  if (navButton) {
    navButton.setAttribute('aria-label', 'Catat transaksi');
    navButton.setAttribute('title', 'Catat transaksi');
    const label = navButton.querySelector('span');
    if (label) label.textContent = 'Catat';
    navButton.setAttribute('aria-expanded', 'false');
  }

  const desktopButton = $('#desktop-add');
  if (desktopButton) {
    desktopButton.setAttribute('aria-label', 'Catat transaksi');
    desktopButton.setAttribute('title', 'Catat transaksi');
    desktopButton.replaceChildren(
      h('span', { 'aria-hidden': 'true' }, '＋'),
      document.createTextNode('CATAT')
    );
  }
}

const originalKantongRoute = route;
route = function () {
  originalKantongRoute();
  syncAddButtonLabels();
};

function setNavAddExpanded(expanded) {
  const button = $('#nav .nav-add');
  if (!button) return;
  button.setAttribute('aria-expanded', String(expanded));
  button.setAttribute('aria-label', expanded ? 'Tutup menu tambah' : 'Catat transaksi');
  button.setAttribute('title', expanded ? 'Tutup menu tambah' : 'Catat transaksi');
  const label = button.querySelector('span');
  if (label) label.textContent = expanded ? 'Tutup' : 'Catat';
}

function openRincianActionMenu() {
  const dialog = $('#quick-dialog');
  const choices = [
    { label: 'Anggaran', icon: IC.anggaran, run: () => budgetEditor() },
    { label: 'Tabungan', icon: IC.tabungan, run: () => goalEditor() }
  ];

  const actionButtons = choices.map(choice => h('button', {
    type: 'button',
    class: 'radial-action',
    'aria-label': 'Tambah ' + choice.label.toLowerCase(),
    onclick: () => {
      dialog.close();
      choice.run();
    }
  },
    h('span', { class: 'radial-action-icon' }, ic(choice.icon)),
    h('span', { class: 'radial-action-label' }, choice.label)
  ));

  const closeButton = h('button', {
    type: 'button',
    class: 'radial-close',
    'aria-label': 'Tutup menu tambah',
    title: 'Tutup',
    onclick: () => dialog.close()
  }, ic('M6 6l12 12|M18 6L6 18'));

  const heading = h('span', { id: 'radial-add-heading', class: 'sr-only' }, 'Tambah ke Rincian');
  const actions = h('div', {
    class: 'radial-add-actions',
    role: 'group',
    'aria-label': 'Pilihan tambah Rincian'
  }, actionButtons[0], closeButton, actionButtons[1]);

  dialog.dataset.variant = 'radial';
  dialog.setAttribute('aria-labelledby', 'radial-add-heading');
  dialog.removeAttribute('aria-label');
  dialog.replaceChildren(h('div', { class: 'radial-add-panel' }, heading, actions));

  dialog.addEventListener('close', () => setNavAddExpanded(false), { once: true });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  }, { once: true });

  setNavAddExpanded(true);
  if (!dialog.open) dialog.showModal();
}

openQuickAdd = function () {
  const raw = location.hash.slice(1);
  const page = ['anggaran', 'tabungan'].includes(raw) ? 'rincian' : raw || 'beranda';

  if (page === 'rincian') return openRincianActionMenu();
  if (page === 'utang') return debtEditor();
  if (page === 'beranda' || page === 'transaksi') return openAdd(null, 'out');
  return openAdd();
};

function editSavingsHistory(entry) {
  const current = S.tx.find(item => item.id === entry.id && item.savingsDeposit === true);
  if (!current) {
    toast('Riwayat setoran tidak ditemukan.', 'error');
    return;
  }

  const amount = moneyInput(current.amt, '100000');
  const date = h('input', { type: 'date', value: current.date, required: '' });
  const goal = S.goals.find(item => item.id === current.goalId);
  const note = goal
    ? 'Setoran untuk target ' + goal.name + '. Perubahan nominal akan menyesuaikan saldo target dan saldo tersedia.'
    : 'Target asal sudah dihapus. Perubahan ini hanya memperbarui riwayat setoran.';

  dialogForm('Edit riwayat tabungan', [
    h('p', { class: 'mute sm' }, note),
    fld('Nominal (Rp)', amount),
    fld('Tanggal', date)
  ], () => {
    const result = updateSavingsEntry(current.id, amount.value, date.value);
    if (result.error) {
      toast(result.error, 'error');
      return false;
    }
    toast('Riwayat setoran diperbarui.', 'success');
  });
}

function confirmDeleteSavingsHistory(entry) {
  const goal = S.goals.find(item => item.id === entry.goalId);
  const message = goal
    ? 'Setoran akan dihapus dari riwayat dan nominalnya dikembalikan ke saldo tersedia.'
    : 'Target asal sudah dihapus. Catatan ini akan dihapus dari riwayat saja.';

  dialogForm('Hapus riwayat setoran?', [
    h('p', { class: 'mute sm' }, message)
  ], () => {
    const result = deleteSavingsEntry(entry.id);
    if (result.error) {
      toast(result.error, 'error');
      return false;
    }
    toast('Riwayat setoran dihapus.', 'success');
  }, 'Hapus');
}

const originalKantongTxRow = txRow;
txRow = function (entry, onDelete) {
  const row = originalKantongTxRow(entry, onDelete);
  if (entry?.savingsDeposit && onDelete && typeof row.querySelector === 'function') {
    const actionGroup = row.querySelector('.item-actions');
    if (actionGroup) {
      actionGroup.append(
        action('edit', 'Edit riwayat tabungan', () => editSavingsHistory(entry)),
        action('trash', 'Hapus riwayat tabungan', () => confirmDeleteSavingsHistory(entry))
      );
    }
  }
  return row;
};

syncAddButtonLabels();
route();
