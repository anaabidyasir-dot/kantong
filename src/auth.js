/* Public entry screens and Google OAuth session lifecycle. */
(() => {
  'use strict';
  const screen = document.getElementById('auth-screen');
  const auth = () => window.KantongCloud.client.auth;
  let busy = false;
  let signedOutPage = 'welcome';
  const brand = '<div class="auth-brand"><img src="assets/logo.webp" width="40" height="40" alt=""><span>Kantong</span></div>';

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
          <h1 id="welcome-title" tabindex="-1">Kenali ke mana<br>uangmu pergi.</h1>
          <p>Catat pemasukan dan pengeluaran, atur anggaran, dan sisihkan uang untuk tujuanmu.</p>
          <button type="button" class="welcome-cta">CATAT UANGKU <span aria-hidden="true">→</span></button>
        </div>
        <small class="welcome-footer">Kantong · Pencatat keuangan pribadi</small>
      </div>
      <div class="welcome-visual" aria-label="Contoh tampilan catatan keuangan">
        <div class="preview-ledger">
          <div class="preview-top"><span>Ringkasan bulan ini</span><span class="preview-example">Contoh</span></div>
          <p class="preview-label">Saldo tersedia</p>
          <strong class="preview-balance">Rp 850.000</strong>
          <div class="preview-bar" aria-hidden="true"><i></i><i></i><i></i></div>
          <div class="preview-totals"><div><span>Pemasukan</span><b>Rp 1.200.000</b></div><div><span>Pengeluaran</span><b>Rp 350.000</b></div></div>
          <div class="preview-row"><span>Makan</span><b>Rp 150.000</b></div>
          <div class="preview-row"><span>Transportasi</span><b>Rp 80.000</b></div>
          <div class="preview-row"><span>Lainnya</span><b>Rp 120.000</b></div>
        </div>
      </div>
    </section>`;
    screen.querySelector('.welcome-cta').addEventListener('click', () => renderLogin(true));
    if (focus) focusHeading();
  }

  function renderLogin(focus = false) {
    signedOutPage = 'login';
    screen.innerHTML = `<section class="auth-card auth-entry entry-motion" aria-labelledby="login-title">
      ${brand}
      <button type="button" class="auth-back"><span aria-hidden="true">←</span> Kembali</button>
      <h1 id="login-title" tabindex="-1">Masuk ke Kantong</h1>
      <p>Gunakan akun Google untuk membuka catatan keuanganmu.</p>
      <button type="button" class="auth-google"><img src="assets/google.svg" width="20" height="20" alt=""><span>Lanjutkan dengan Google</span></button>
      <p id="auth-message" class="auth-message error" role="status" hidden></p>
      <p class="auth-note">Akun baru dibuat saat pertama kali masuk. Sudah punya catatan? Gunakan akun Google yang terhubung dengan Kantong.</p>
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
    // An email confirmation may have completed in a different tab or device.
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
