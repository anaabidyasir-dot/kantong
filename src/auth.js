(() => {
  'use strict';
  const screen = document.getElementById('auth-screen');
  const auth = () => window.KantongCloud.client.auth;
  let busy = false;
  let signedOutPage = 'welcome';
  const brand = '<div class="auth-brand"><img src="assets/logo.webp" width="40" height="40" alt=""><span>Kantong</span></div>';

  function renderDemoLedger(mount) {
    if (!mount) return;

    const initial = () => ({
      income: 1200000,
      expenses: [
        { id: 'makan', name: 'Makan', amount: 125000, color: '#0f6b55' },
        { id: 'transport', name: 'Transport', amount: 80000, color: '#e3a50b' },
        { id: 'lainnya', name: 'Lainnya', amount: 120000, color: '#91aaa0' }
      ]
    });
    let state = initial();
    const rupiah = value => new Intl.NumberFormat('id-ID', {
      style: 'currency', currency: 'IDR', maximumFractionDigits: 0
    }).format(value).replace(/\u00a0/g, ' ');
    const totalExpenses = () => state.expenses.reduce((sum, item) => sum + item.amount, 0);

    mount.innerHTML = `
      <div class="preview-ledger demo-ledger" aria-label="Simulasi catatan keuangan">
        <div class="preview-top">
          <span class="preview-origin"><i aria-hidden="true"></i>Contoh</span>
          <button type="button" class="demo-reset" data-demo-action="reset" aria-label="Atur ulang data contoh" title="Atur ulang data contoh">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 7v5h-5M4.8 10a7.5 7.5 0 0 1 13-2L20 12M4 17v-5h5m10.2 2a7.5 7.5 0 0 1-13 2L4 12"/></svg>
          </button>
        </div>
        <p class="preview-label">Saldo</p>
        <strong class="preview-balance" data-demo-balance>Rp 875.000</strong>
        <div class="preview-bar demo-bar" data-demo-bar role="img" aria-label="Komposisi pengeluaran contoh">
          <i data-demo-segment="makan"></i><i data-demo-segment="transport"></i><i data-demo-segment="lainnya"></i>
        </div>
        <div class="preview-totals demo-totals">
          <div>
            <span>Masuk</span>
            <div class="demo-total-line">
              <b data-demo-income>Rp 1.200.000</b>
              <button type="button" class="demo-mini-add" data-demo-action="income" aria-label="Tambah pemasukan Rp 50.000" title="Tambah pemasukan Rp 50.000">+</button>
            </div>
          </div>
          <div class="demo-total-out"><span>Keluar</span><b data-demo-expenses>Rp 325.000</b></div>
        </div>
        <div class="demo-categories">
          <div class="preview-row demo-category" data-demo-category="makan">
            <span class="demo-category-name"><i aria-hidden="true"></i>Makan</span>
            <b data-demo-amount="makan">Rp 125.000</b>
            <span class="demo-controls">
              <button type="button" data-demo-action="minus" data-demo-id="makan" aria-label="Kurangi pengeluaran Makan Rp 5.000">−</button>
              <button type="button" data-demo-action="plus" data-demo-id="makan" aria-label="Tambah pengeluaran Makan Rp 5.000">+</button>
            </span>
          </div>
          <div class="preview-row demo-category" data-demo-category="transport">
            <span class="demo-category-name"><i aria-hidden="true"></i>Transport</span>
            <b data-demo-amount="transport">Rp 80.000</b>
            <span class="demo-controls">
              <button type="button" data-demo-action="minus" data-demo-id="transport" aria-label="Kurangi pengeluaran Transport Rp 5.000">−</button>
              <button type="button" data-demo-action="plus" data-demo-id="transport" aria-label="Tambah pengeluaran Transport Rp 5.000">+</button>
            </span>
          </div>
          <div class="preview-row demo-category" data-demo-category="lainnya">
            <span class="demo-category-name"><i aria-hidden="true"></i>Lainnya</span>
            <b data-demo-amount="lainnya">Rp 120.000</b>
            <span class="demo-controls">
              <button type="button" data-demo-action="minus" data-demo-id="lainnya" aria-label="Kurangi pengeluaran Lainnya Rp 5.000">−</button>
              <button type="button" data-demo-action="plus" data-demo-id="lainnya" aria-label="Tambah pengeluaran Lainnya Rp 5.000">+</button>
            </span>
          </div>
        </div>
        <p class="demo-feedback" data-demo-feedback aria-live="polite">Coba tombol + atau −. Ini hanya simulasi, tidak disimpan.</p>
      </div>`;

    const update = message => {
      const total = totalExpenses();
      mount.querySelector('[data-demo-balance]').textContent = rupiah(state.income - total);
      mount.querySelector('[data-demo-income]').textContent = rupiah(state.income);
      mount.querySelector('[data-demo-expenses]').textContent = rupiah(total);

      state.expenses.forEach(item => {
        mount.querySelector('[data-demo-amount="' + item.id + '"]').textContent = rupiah(item.amount);
        const segment = mount.querySelector('[data-demo-segment="' + item.id + '"]');
        segment.style.width = (total > 0 ? item.amount / total * 100 : 0) + '%';
        segment.hidden = item.amount <= 0;
      });

      const balance = state.income - total;
      mount.querySelector('[data-demo-balance]').classList.toggle('demo-negative', balance < 0);
      mount.querySelector('[data-demo-bar]').setAttribute(
        'aria-label',
        'Komposisi pengeluaran. Makan ' + rupiah(state.expenses[0].amount) +
        ', Transport ' + rupiah(state.expenses[1].amount) +
        ', Lainnya ' + rupiah(state.expenses[2].amount)
      );
      if (message) mount.querySelector('[data-demo-feedback]').textContent = message;
    };

    mount.addEventListener('click', event => {
      const button = event.target.closest('button[data-demo-action]');
      if (!button || !mount.contains(button)) return;

      const action = button.dataset.demoAction;
      if (action === 'reset') {
        state = initial();
        update('Data contoh dikembalikan ke angka awal.');
        return;
      }
      if (action === 'income') {
        state.income = Math.min(50000000, state.income + 50000);
        update('Pemasukan contoh bertambah Rp 50.000.');
        return;
      }

      const item = state.expenses.find(row => row.id === button.dataset.demoId);
      if (!item) return;
      item.amount = action === 'plus'
        ? Math.min(5000000, item.amount + 5000)
        : Math.max(0, item.amount - 5000);
      update(item.name + (action === 'plus' ? ' bertambah Rp 5.000.' : ' berkurang Rp 5.000.'));
    });

    update();
  }


  function message(text) {
    const box = screen.querySelector('#auth-message');
    if (box) { box.textContent = text; box.hidden = !text; }
  }

  function focusHeading() {
    screen.querySelector('h1')?.focus();
  }


  function renderWelcome(focus = false) {
    signedOutPage = 'welcome';
    screen.innerHTML = `<section class="welcome-layout entry-motion" aria-labelledby="welcome-title">
      <div class="welcome-copy">
        ${brand}
        <div class="welcome-main">
          <p class="auth-eyebrow">PENCATAT KEUANGAN MAHASISWA</p>
          <h1 id="welcome-title" tabindex="-1">Pahami pengeluaranmu.<br>Rencanakan langkah berikutnya.</h1>
          <p>Catat uang masuk dan keluar, pantau anggaran, lalu sisihkan uang untuk tujuanmu.</p>
          <button type="button" class="welcome-cta">Masuk ke Kantong <span aria-hidden="true">→</span></button>
        </div>
        <small class="welcome-footer">Kantong · Pencatat keuangan pribadi</small>
      </div>
      <div class="welcome-visual">
        <div class="welcome-demo-heading">
          <span>CONTOH INTERAKTIF</span>
          <p>Coba ubah angka. Saldo akan dihitung ulang secara langsung.</p>
        </div>
        <div class="demo-ledger-mount"></div>
      </div>
    </section>`;
    screen.querySelector('.welcome-cta').addEventListener('click', () => renderLogin(true));
    renderDemoLedger(screen.querySelector('.demo-ledger-mount'));
    if (focus) focusHeading();
  }

  
  function renderLogin(focus = false) {
    signedOutPage = 'login';
    screen.innerHTML = `<section class="auth-login-layout entry-motion" aria-labelledby="login-title">
      <div class="auth-login-form">
        <div class="auth-entry-top">
          ${brand}
          <button type="button" class="auth-back"><span aria-hidden="true">←</span> Beranda</button>
        </div>
        <div class="auth-login-body">
          <p class="auth-eyebrow">AKUN KANTONG</p>
          <h1 id="login-title" tabindex="-1">Masuk ke Kantong</h1>
          <p>Gunakan akun Google untuk membuka dan menyinkronkan catatan keuanganmu.</p>
          <button type="button" class="auth-google"><img src="assets/google.svg" width="20" height="20" alt=""><span>Lanjutkan dengan Google</span></button>
          <p id="auth-message" class="auth-message error" role="status" hidden></p>
          <p class="auth-note">Akun baru dibuat saat pertama kali masuk. Gunakan akun Google yang sama di semua perangkat.</p>
        </div>
        <small class="auth-footer">Kantong · Catatan keuanganmu tetap milikmu.</small>
      </div>
      <div class="auth-demo-panel">
        <div class="auth-demo-copy">
          <span>DATA CONTOH</span>
          <h2>Coba dulu, tanpa mengubah data akun.</h2>
          <p>Tekan tombol + dan − pada simulasi. Angka ini tidak disimpan.</p>
        </div>
        <div class="demo-ledger-mount"></div>
      </div>
    </section>`;
    const google = screen.querySelector('.auth-google');
    const back = screen.querySelector('.auth-back');
    back.addEventListener('click', () => { if (!busy) renderWelcome(true); });
    google.addEventListener('click', async () => {
      if (busy) return;
      busy = true;
      google.disabled = back.disabled = true;
      google.querySelector('span').textContent = 'Membuka Google…';
      message('');
      try {
        const { error } = await auth().signInWithOAuth({
          provider: 'google',
          options: { redirectTo: location.origin + location.pathname, queryParams: { prompt: 'select_account' } }
        });
        if (error) throw error;
      } catch (error) {
        busy = false;
        google.disabled = back.disabled = false;
        google.querySelector('span').textContent = 'Lanjutkan dengan Google';
        message(error?.code === 'provider_disabled' ? 'Login Google belum diaktifkan.' : 'Belum bisa membuka Google. Periksa koneksi dan coba lagi.');
      }
    });
    renderDemoLedger(screen.querySelector('.demo-ledger-mount'));
    if (focus) focusHeading();
  }

    function renderLoading() {
    screen.innerHTML = '<section class="auth-card loading-card"><img class="loading-logo" src="assets/logo.webp" alt=""><h1>Menyiapkan Kantong</h1><p>Memuat catatan akunmu.</p><div class="loading-track" role="progressbar" aria-label="Memuat akun"><i></i></div></section>';
  }

  function renderSetup() {
    screen.innerHTML = '<section class="auth-card"><h1>Kantong belum terhubung</h1><p>Periksa koneksi dan konfigurasi Supabase, lalu muat ulang halaman.</p><button type="button" class="welcome-cta">Muat ulang</button></section>';
    screen.querySelector('button').addEventListener('click', () => location.reload());
  }

  function showSignedIn(session) {
    const previous = window.KANTONG_CURRENT_USER;
    const user = session?.user || null;
    window.KANTONG_CURRENT_USER = user;
    const changed = Boolean(previous && user && previous.id !== user.id);
    if (changed) window.KANTONG_CLOUD_READY = false;
    const loading = Boolean(user && (!window.KANTONG_CLOUD_READY || changed));
    if (loading) renderLoading();
    screen.hidden = Boolean(user && !loading);
    document.body.classList.toggle('auth-signed-out', !user || loading);
    document.body.classList.toggle('auth-booting', loading);
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('kantong-auth-change', { detail: { session: session || null } }));
    }, 0);
  }

  async function start() {
    renderLoading();
    if (!window.KantongCloud?.configured) { renderSetup(); return; }
    const { data, error } = await auth().getSession();
    if (error) throw error;
    if (!data.session) {
      if (KantongAuthRedirect.callbackError) {
        renderLogin();
        message('Tautan autentikasi tidak valid atau kedaluwarsa. Silakan masuk kembali.');
      } else renderWelcome();
    }
    showSignedIn(data.session);
    auth().onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') { busy = false; renderWelcome(); }
      else if (!session && signedOutPage === 'welcome' && !screen.querySelector('.welcome-layout')) renderWelcome();
      showSignedIn(session);
    });
    if (data.session && KantongAuthRedirect.callbackError) {
      setTimeout(() => window.dispatchEvent(new CustomEvent('kantong-auth-notice', {detail:'Tautan tidak dapat digunakan. Periksa status email pada Setting.'})), 0);
    }
    if (data.session) {
      const fresh = await auth().getUser();
      if (!fresh.error && fresh.data?.user?.id === data.session.user.id &&
          fresh.data.user.email !== data.session.user.email &&
          window.KANTONG_CURRENT_USER?.id === data.session.user.id) {
        await auth().refreshSession();
      }
    }
  }

  start().catch(() => {
    if (window.KANTONG_CURRENT_USER) return;
    document.body.classList.remove('auth-booting');
    document.body.classList.add('auth-signed-out');
    renderLogin();
    message('Kantong belum bisa terhubung. Muat ulang halaman dan coba lagi.');
  });
})();
