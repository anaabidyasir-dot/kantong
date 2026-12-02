/* Verify email changes separately from the persistent Google login session. */
(() => {
  'use strict';
  const status = document.getElementById('confirm-status');
  const button = document.getElementById('confirm-action');
  const query = new URLSearchParams(location.search);
  const fragment = new URLSearchParams(location.hash.slice(1));
  const token = query.get('token_hash');
  const type = query.get('type');
  const hasError = [query, fragment].some(p => p.has('error') || p.has('error_code'));
  const legacyResult = fragment.has('access_token') || query.has('message') || fragment.has('message');
  // Strip sensitive URL data before any interaction; do not log it or persist it.
  history.replaceState(null, '', location.pathname);
  if (hasError) {
    status.textContent = 'Tautan tidak valid atau sudah kedaluwarsa. Periksa apakah email sudah berubah di Setting sebelum meminta tautan baru.';
    return;
  }
  if (!token || type !== 'email_change') {
    status.textContent = legacyResult
      ? 'Tautan telah diproses. Jika konfirmasi email aman aktif, selesaikan juga tautan di alamat lainnya. Periksa email akun di Setting.'
      : 'Tautan tidak lengkap. Buka email konfirmasi terbaru. Jika sudah mengonfirmasi, periksa Setting.';
    return;
  }
  status.textContent = 'Tekan tombol di bawah untuk mengonfirmasi perubahan email Kantong. Jika diminta dua konfirmasi, lakukan langkah yang sama pada kedua alamat.';
  button.hidden = false;
  button.addEventListener('click', async () => {
    if (button.disabled) return;
    button.disabled = true;
    status.textContent = 'Memverifikasi email…';
    let client;
    try {
      const config = window.KANTONG_SUPABASE_CONFIG;
      client = window.supabase.createClient(config.url, config.publishableKey, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'kantong-email-confirm' }
      });
      const { data, error } = await client.auth.verifyOtp({ token_hash: token, type: 'email_change' });
      if (error) throw error;
      button.hidden = true;
      status.textContent = data?.session
        ? 'Konfirmasi selesai. Kembali ke Kantong dan periksa email akun. Gunakan akun Google yang sama untuk masuk.'
        : 'Konfirmasi diterima. Jika masih ada tautan di alamat email lainnya, konfirmasi tautan tersebut. Email akun baru berubah setelah semua konfirmasi selesai.';
    } catch (error) {
      status.textContent = error?.code === 'otp_expired' || error?.status === 403
        ? 'Tautan sudah dipakai atau kedaluwarsa. Periksa status email di Setting; jika belum berubah, minta tautan baru.'
        : 'Konfirmasi belum berhasil. Periksa koneksi atau buka tautan terbaru; kamu juga dapat memeriksa email akun di Setting.';
      button.disabled = false;
    }
  });
})();
