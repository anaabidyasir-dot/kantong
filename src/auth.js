/* Passwordless sign-in: Google OAuth or a six-digit email code. */
(() => {
  'use strict';
  const screen = document.getElementById('auth-screen');
  const $ = selector => screen.querySelector(selector);
  let pendingEmail = '';
  let busy = false;
  let cooldownTimer;
  const resendAfter = new Map();
  const auth = () => window.KantongCloud.client.auth;

  function message(text, kind = 'error') {
    const box = $('#auth-message');
    if (!box) return;
    box.textContent = text || '';
    box.className = 'auth-message ' + kind;
    box.hidden = !text;
  }

  function errorMessage(error, action) {
    const code = error?.code || '';
    if (error?.status === 429 || /rate_limit|over_email_send|over_request/.test(code))
      return 'Terlalu banyak permintaan. Coba lagi dalam beberapa saat.';
    if (code === 'otp_expired' || (action === 'verify' && error?.status === 403))
      return 'Kode salah atau sudah kedaluwarsa. Periksa kode atau kirim ulang.';
    if (code === 'email_address_invalid' || code === 'validation_failed')
      return 'Periksa kembali alamat email atau kode yang kamu masukkan.';
    if (code === 'email_address_not_authorized')
      return 'Pengiriman email belum tersedia untuk alamat ini. Hubungi pengelola Kantong.';
    if (code === 'provider_disabled' || code === 'signup_disabled')
      return 'Metode masuk belum aktif. Hubungi pengelola Kantong.';
    return action === 'verify' ? 'Kode belum berhasil diverifikasi. Periksa koneksi dan coba lagi.' :
      action === 'google' ? 'Belum bisa masuk dengan Google. Coba lagi.' :
      'Kode belum bisa dikirim. Periksa koneksi dan coba lagi.';
  }

  function renderLoading() {
    screen.innerHTML = '';
    const card = document.createElement('section');
    card.className = 'auth-card';
    const heading = document.createElement('h1');
    heading.textContent = 'Menyiapkan Kantong';
    const p = document.createElement('p');
    p.textContent = 'Memuat catatan akunmu.';
    const mark=document.createElement('img');mark.src='assets/logo.webp';mark.alt='';mark.className='loading-logo';
    const track=document.createElement('div');track.className='loading-track';track.setAttribute('role','progressbar');track.setAttribute('aria-label','Memuat akun');track.append(document.createElement('i'));
    card.classList.add('loading-card');card.append(mark,heading,p,track);
    screen.append(card);
  }

  function renderSetup() {
    screen.innerHTML = '';
    const card = document.createElement('section');
    card.className = 'auth-card';
    const heading = document.createElement('h1');
    heading.textContent = 'Hubungkan Kantong ke Supabase';
    const p = document.createElement('p');
    p.textContent = window.KantongCloud && window.KantongCloud.setupMessage
      ? window.KantongCloud.setupMessage
      : 'Isi konfigurasi Supabase sebelum akun dapat digunakan.';
    const ol = document.createElement('ol');
    [
      'Buka Supabase Dashboard untuk project Kantong.',
      'Salin Project URL dan Publishable key dari Project Settings → API Keys.',
      'Buka file supabase-config.js di GitHub, lalu isi publishableKey. Jangan gunakan service_role key.',
      'Jalankan supabase-schema.sql di SQL Editor.'
    ].forEach(text => {
      const li = document.createElement('li');
      li.textContent = text;
      ol.append(li);
    });
    card.append(heading, p, ol);
    screen.append(card);
  }


  function renderAuth() {
    clearInterval(cooldownTimer);
    const step = Boolean(pendingEmail);
    const card = document.createElement('section');
    card.className = 'auth-card auth-entry';
    card.innerHTML = `
      <div class="auth-brand"><span class="auth-brand-mark"><img src="assets/logo.webp" alt=""></span><span>Kantong</span></div>
      <h1>${step ? 'Periksa emailmu' : 'Masuk ke Kantong'}</h1>
      <p class="auth-intro"></p>
      ${step ? '' : '<button type="button" class="auth-google"><img src="assets/google.svg" width="20" height="20" alt="">Lanjutkan dengan Google</button><div class="auth-divider">atau</div>'}
      <form class="auth-form" novalidate>
        <label>${step ? 'Kode verifikasi' : 'Email'}
          ${step ? '<input name="otp" class="otp-input" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" placeholder="000000" required>' : '<input name="email" type="email" autocomplete="email" maxlength="254" placeholder="nama@email.com" required>'}
        </label>
        <button type="submit" class="btn auth-submit">${step ? 'Verifikasi' : 'Kirim Kode Masuk'}</button>
      </form>
      ${step ? '<div class="auth-links"><button type="button" data-resend>Kirim ulang kode</button><button type="button" data-back>Ubah email</button></div>' : '<p class="auth-note">Belum punya akun? Akun dibuat otomatis saat email terverifikasi atau kamu masuk dengan Google.</p>'}
      <p id="auth-message" class="auth-message" role="status" hidden></p>`;
    card.querySelector('.auth-intro').textContent = step
      ? 'Masukkan 6 digit kode yang dikirim ke ' + pendingEmail + '.'
      : 'Buka catatan keuanganmu tanpa kata sandi.';
    screen.replaceChildren(card);
    const form = card.querySelector('form');
    const input = form.querySelector('input');
    const submit = form.querySelector('button');
    const google = card.querySelector('.auth-google');
    const resend = card.querySelector('[data-resend]');
    const back = card.querySelector('[data-back]');
    const emailForStep = pendingEmail;
    function updateControls() {
      const seconds = Math.max(0, Math.ceil(((resendAfter.get(emailForStep) || 0) - Date.now()) / 1000));
      input.disabled = busy;
      submit.disabled = busy;
      if (google) google.disabled = busy;
      if (back) back.disabled = busy;
      if (resend) {
        resend.disabled = busy || seconds > 0;
        resend.textContent = seconds ? 'Kirim ulang (' + seconds + ' dtk)' : 'Kirim ulang kode';
      }
    }
    function setBusy(value) { busy = value; updateControls(); }
    updateControls();
    if (step) {
      cooldownTimer = setInterval(() => {
        if (!card.isConnected) { clearInterval(cooldownTimer); return; }
        updateControls();
      }, 500);
      input.addEventListener('input', () => { input.value = input.value.replace(/[^0-9]/g, '').slice(0, 6); });
      back.addEventListener('click', () => {
        if (busy) return;
        pendingEmail = '';
        renderAuth();
        const emailInput = $('[name=email]');
        emailInput.value = emailForStep;
        emailInput.focus();
      });
      resend.addEventListener('click', async () => {
        if (busy || Date.now() < (resendAfter.get(emailForStep) || 0)) return;
        setBusy(true);
        try {
          await sendCode(emailForStep);
          message('Kode baru dikirim. Gunakan kode dari email terbaru.', 'success');
        } catch (error) { message(errorMessage(error, 'send')); }
        finally { setBusy(false); }
      });
    }
    if (google) google.addEventListener('click', async () => {
      if (busy) return;
      setBusy(true);
      try {
        const { error } = await auth().signInWithOAuth({
          provider: 'google',
          options: { redirectTo: window.location.origin + window.location.pathname }
        });
        if (error) throw error;
      } catch (error) { message(errorMessage(error, 'google')); setBusy(false); }
    });
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (busy) return;
      const value = input.value.trim();
      if (!step && (!value || !input.validity.valid)) {
        message('Masukkan alamat email yang benar.'); input.focus(); return;
      }
      if (step && !/^[0-9]{6}$/.test(value)) {
        message('Masukkan tepat 6 digit kode.'); input.focus(); return;
      }
      setBusy(true);
      submit.textContent = step ? 'Memverifikasi…' : 'Mengirim…';
      try {
        if (step) {
          const { data, error } = await auth().verifyOtp({ email: emailForStep, token: value, type: 'email' });
          if (error) throw error;
          if (!data?.session) throw Error('No session');
          pendingEmail = '';
          clearInterval(cooldownTimer);
          showSignedIn(data.session);
        } else {
          const email = value.toLowerCase();
          if (Date.now() >= (resendAfter.get(email) || 0)) await sendCode(email);
          pendingEmail = email;
          busy = false;
          renderAuth();
          $('[name=otp]').focus();
        }
      } catch (error) { message(errorMessage(error, step ? 'verify' : 'send')); }
      finally {
        setBusy(false);
        submit.textContent = step ? 'Verifikasi' : 'Kirim Kode Masuk';
      }
    });
  }

  async function sendCode(email) {
    const { error } = await auth().signInWithOtp({ email, options: { shouldCreateUser: true } });
    if (error) throw error;
    resendAfter.set(email, Date.now() + 60000);
  }

  function showSignedIn(session) {
    const previous = window.KANTONG_CURRENT_USER;
    const user = session?.user || null;
    window.KANTONG_CURRENT_USER = user;
    const changed = Boolean(previous && user && previous.id !== user.id);
    if (changed) window.KANTONG_CLOUD_READY = false;
    const loading = Boolean(user && (!window.KANTONG_CLOUD_READY || changed));
    if (user) { clearInterval(cooldownTimer); pendingEmail = ''; }
    if (loading) renderLoading();
    screen.hidden = Boolean(user && !loading);
    document.body.classList.toggle('auth-signed-out', !user || loading);
    document.body.classList.toggle('auth-booting', loading);
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('kantong-auth-change', { detail: { session: session || null } }));
    }, 0);
  }

  async function start() {
    document.body.classList.add('auth-booting');
    if (!window.KantongCloud?.configured) {
      document.body.classList.add('auth-signed-out');
      renderSetup();
      return;
    }
    renderAuth();
    auth().onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') { pendingEmail = ''; busy = false; renderAuth(); }
      showSignedIn(session);
    });
    const { data, error } = await auth().getSession();
    showSignedIn(error ? null : data.session);
    if (error || KantongAuthRedirect.callbackError) {
      const text = 'Tautan autentikasi tidak valid atau sudah kedaluwarsa. Minta tautan baru atau masuk kembali.';
      if (data?.session) setTimeout(() => window.dispatchEvent(new CustomEvent('kantong-auth-notice', { detail: text })), 0);
      else message(text);
    }
  }

  start().catch(() => {
    document.body.classList.remove('auth-booting');
    document.body.classList.add('auth-signed-out');
    renderAuth();
    message('Kantong belum bisa terhubung. Muat ulang halaman dan coba lagi.');
  });
})();
