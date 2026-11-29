/* Access phrase + in-browser decryption for the past-paper PDFs.
   The site only holds encrypted files. The phrase never leaves the browser: it is turned into a key
   (PBKDF2-SHA256, 600k rounds) and the key opens AES-256-GCM files. See _build/encrypt_pdfs.py. */
(function () {
  'use strict';
  const W = window, KEY = 'tnusrb2:vk';
  const enc = s => new TextEncoder().encode(s);
  const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const b64 = u8 => btoa(String.fromCharCode.apply(null, u8));
  const subtle = () => (W.crypto && W.crypto.subtle) || null;
  const get = () => { try { return sessionStorage.getItem(KEY) || localStorage.getItem(KEY); } catch (e) { return null; } };
  let cached = null;

  const vault = () => (W.SITE && W.SITE.pyqvault) || null;
  async function importKey(raw) { return subtle().importKey('raw', raw, 'AES-GCM', false, ['decrypt']); }
  async function verify(key) {
    const v = vault(); const c = unb64(v.check);
    try { await subtle().decrypt({ name: 'AES-GCM', iv: c.slice(0, 12), additionalData: enc('vault') }, key, c.slice(12)); return true; } catch (e) { return false; }
  }

  const Vault = {
    supported() { return !!subtle() && !!vault(); },
    // Returns the unlocked key from this browser session (or "remember" storage), or null.
    async key() {
      if (cached) return cached;
      const raw = get(); if (!raw || !this.supported()) return null;
      try { const k = await importKey(unb64(raw)); if (await verify(k)) return (cached = k); } catch (e) { /* fall through */ }
      this.lock(); return null;
    },
    unlocked() { return !!cached || !!get(); },
    async unlock(phrase, remember) {
      if (!this.supported()) throw new Error('This browser cannot unlock the papers. Use a current Chrome, Edge, Firefox or Safari over https.');
      const v = vault(); const base = await subtle().importKey('raw', enc(String(phrase).trim()), 'PBKDF2', false, ['deriveBits']);
      const bits = new Uint8Array(await subtle().deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unb64(v.salt), iterations: v.iter }, base, 256));
      const k = await importKey(bits);
      if (!(await verify(k))) throw new Error('That phrase is not right. Check it and try again.');
      cached = k;
      try { sessionStorage.setItem(KEY, b64(bits)); if (remember) localStorage.setItem(KEY, b64(bits)); else localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
      W.dispatchEvent(new Event('tn:vault'));
      return k;
    },
    lock() { cached = null; try { sessionStorage.removeItem(KEY); localStorage.removeItem(KEY); } catch (e) { /* ignore */ } W.dispatchEvent(new Event('tn:vault')); },
    // Fetch an encrypted paper and return a ready-to-open blob URL.
    async open(paper, url) {
      const k = await this.key(); if (!k) throw new Error('locked');
      const res = await fetch(url, { cache: 'no-cache' }); if (!res.ok) throw new Error('Could not download the file (' + res.status + ').');
      const buf = new Uint8Array(await res.arrayBuffer());
      let plain;
      try { plain = await subtle().decrypt({ name: 'AES-GCM', iv: buf.slice(0, 12), additionalData: enc(paper.id) }, k, buf.slice(12)); }
      catch (e) { throw new Error('This file could not be decrypted. It may be damaged or from an older vault.'); }
      return URL.createObjectURL(new Blob([plain], { type: 'application/pdf' }));
    },
    // Unlock card used on the library page and on each paper's page.
    form(host, opts) {
      opts = opts || {};
      const svg = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
      const LOCK = svg('<rect x="4" y="10.5" width="16" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/><circle cx="12" cy="15.5" r="1.2" fill="currentColor" stroke="none"/>');
      const OPEN = svg('<rect x="4" y="10.5" width="16" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 7.2-2.4"/>');
      const EYE = svg('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>');
      const SHIELD = svg('<path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/>');
      const list = (W.SITE && W.SITE.pyq) || [], yrs = list.map(p => p.year);
      const meta = list.length ? list.length + ' papers' : 'Past papers', span = yrs.length ? Math.min.apply(null, yrs) + ' to ' + Math.max.apply(null, yrs) : '';
      const UNLOCK = OPEN + '<span>Unlock papers</span>';
      host.innerHTML = '<div class="qp-gate">' +
        '<aside class="qp-gate-side"><div class="qp-gate-badge">' + LOCK + '</div>' +
        '<div><div class="qp-gate-name">Past question papers</div><div class="qp-gate-sub">Locked for your study group</div><div class="qp-gate-meta">' + meta + (span ? ' · ' + span : '') + '</div></div>' +
        '<div class="qp-gate-rows" aria-hidden="true"><div class="qp-gate-row"><i></i><div><span class="a"></span><span class="b"></span></div></div><div class="qp-gate-row"><i></i><div><span class="a"></span><span class="b"></span></div></div><div class="qp-gate-row"><i></i><div><span class="a"></span><span class="b"></span></div></div></div>' +
        '<div class="qp-gate-tags"><span>' + meta + '</span>' + (span ? '<span>' + span + '</span>' : '') + '</div></aside>' +
        '<div class="qp-gate-main"><div><div class="qp-gate-title" role="heading" aria-level="2">' + (opts.title || 'Unlock the papers') + '</div>' +
        '<p class="qp-gate-help">' + (opts.text || 'Enter the access phrase your friend shared. You only need it once.') + '</p></div>' +
        '<form class="qp-lockform" autocomplete="off"><label class="qp-label" for="qpPhrase">Access phrase</label>' +
        '<div class="qp-field"><input id="qpPhrase" type="password" name="phrase" placeholder="xxxx-xxxx-xxxx-xxxx-xxxx" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" required>' +
        '<button class="qp-eye" type="button" aria-label="Show phrase" aria-pressed="false" title="Show phrase">' + EYE + '</button></div>' +
        '<button class="btn primary qp-unlock" type="submit">' + UNLOCK + '</button></form>' +
        '<label class="qp-switch"><input type="checkbox" name="remember"><span class="qp-track" aria-hidden="true"></span><span class="qp-switch-t"><span>Remember on this device</span><small>Stay unlocked until you tap Lock</small></span></label>' +
        '<p class="qp-err" role="alert" hidden></p>' +
        '<p class="qp-gate-foot">' + SHIELD + '<span>Checked in your browser. The phrase never leaves your device.</span></p></div></div>';
      const box = host.querySelector('.qp-gate'), f = host.querySelector('form'), field = host.querySelector('.qp-field'), err = host.querySelector('.qp-err');
      const btn = f.querySelector('button[type=submit]'), rem = host.querySelector('input[name=remember]'), eye = host.querySelector('.qp-eye');
      eye.addEventListener('click', () => { const show = f.phrase.type === 'password'; f.phrase.type = show ? 'text' : 'password'; eye.setAttribute('aria-pressed', show ? 'true' : 'false'); eye.setAttribute('aria-label', show ? 'Hide phrase' : 'Show phrase'); eye.title = show ? 'Hide phrase' : 'Show phrase'; f.phrase.focus(); });
      f.phrase.addEventListener('input', () => { field.classList.remove('bad'); err.hidden = true; });
      f.addEventListener('submit', async e => {
        e.preventDefault(); err.hidden = true; field.classList.remove('bad'); btn.disabled = true; btn.classList.add('busy'); btn.innerHTML = '<span>Checking…</span>';
        try { await Vault.unlock(f.phrase.value, rem.checked); if (opts.onUnlock) opts.onUnlock(); }
        catch (ex) {
          err.textContent = ex.message; err.hidden = false; field.classList.add('bad');
          box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
          btn.disabled = false; btn.classList.remove('busy'); btn.innerHTML = UNLOCK; f.phrase.select();
        }
      });
      return f;
    }
  };
  W.TNVault = Vault;
})();
