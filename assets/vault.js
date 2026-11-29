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
    // Small unlock form used by the library and the viewer.
    form(host, opts) {
      opts = opts || {};
      host.innerHTML = '<div class="qp-lock"><span class="em" aria-hidden="true">🔒</span><b>' + (opts.title || 'These papers are protected') + '</b>' +
        '<p>' + (opts.text || 'Enter the access phrase you were given to open them. It is checked in your browser and never sent anywhere.') + '</p>' +
        '<form class="qp-lockform" autocomplete="off"><input type="password" name="phrase" placeholder="Access phrase" aria-label="Access phrase" autocomplete="off" autocapitalize="off" spellcheck="false" required>' +
        '<button class="btn primary" type="submit">Unlock</button></form>' +
        '<label class="qp-remember"><input type="checkbox" name="remember"> Remember on this device</label><p class="qp-err" role="alert" hidden></p></div>';
      const f = host.querySelector('form'), err = host.querySelector('.qp-err'), btn = f.querySelector('button'), rem = host.querySelector('input[name=remember]');
      f.addEventListener('submit', async e => {
        e.preventDefault(); err.hidden = true; btn.disabled = true; btn.textContent = 'Checking…';
        try { await Vault.unlock(f.phrase.value, rem.checked); if (opts.onUnlock) opts.onUnlock(); }
        catch (ex) { err.textContent = ex.message; err.hidden = false; btn.disabled = false; btn.textContent = 'Unlock'; f.phrase.select(); }
      });
      return f;
    }
  };
  W.TNVault = Vault;
})();
