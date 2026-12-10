/* Camada de persistência (versão GitHub Pages): planilha Google via Apps Script, protegida por senha.
   A senha é conferida no servidor; sem senha válida o script não devolve nem grava nada. */
(function () {
  const API = 'https://script.google.com/macros/s/AKfycbwQnUJYIXbMlTthYUMgXWb1-qQitbTLPClNN4fcyli4cDLyqEbzud77US_i5Yx-HhDM/exec';
  const S = { ok: false, err: '', role: null, capex: {}, ini: {}, log: {} };
  const E = U.E;
  let senha = null;
  async function call(body) {
    const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ senha }, body)) });
    const j = await r.json(); if (!j.ok) throw new Error(j.erro || 'falha'); return j;
  }
  /* tela de senha antes de mostrar qualquer número */
  S.gate = function () {
    return new Promise(resolve => {
      const tryLogin = async (v, msg) => {
        senha = v;
        try { const j = await call({ a: 'all' }); try { sessionStorage.setItem('ub_s', v); } catch {} resolve(j); }
        catch (e) { try { sessionStorage.removeItem('ub_s'); } catch {} show(e.message === 'senha' ? 'Senha incorreta. Tente de novo.' : 'Não foi possível conectar: ' + e.message); }
      };
      const show = msg => {
        const g = document.getElementById('gate'); g.classList.add('on');
        g.innerHTML = `<form class="card gbox"><img src="logo.png" alt="Ulibox"><h2>Inteligência Financeira 2027</h2><p class="sub">Acesso restrito aos sócios da Ulibox.</p><label>Senha<input class="inp" type="password" id="gpw" autocomplete="current-password" required></label>${msg ? `<p class="neg sub">${msg}</p>` : ''}<button class="btn" type="submit">Entrar</button></form>`;
        g.querySelector('form').onsubmit = e => { e.preventDefault(); const v = document.getElementById('gpw').value; if (v) { g.querySelector('button').disabled = true; tryLogin(v); } };
        setTimeout(() => document.getElementById('gpw')?.focus(), 50);
      };
      let saved = null; try { saved = sessionStorage.getItem('ub_s'); } catch {}
      saved ? tryLogin(saved) : show('');
    });
  };
  S.init = async function () {
    const j = await S.gate(); document.getElementById('gate').classList.remove('on');
    S.role = j.role; const d = j.dados || {};
    E.imp = d.periodos || {}; if (d.config?.premissas) E.cfg = Object.assign(E.cfg, d.config.premissas);
    S.capex = d.capex || {}; S.ini = d.iniciativas || {}; S.log = d.log || {}; S.ok = true;
    if (S.role !== 'edit') document.body.classList.add('ro');
    return true;
  };
  S.logout = () => { try { sessionStorage.removeItem('ub_s'); } catch {} location.reload(); };
  const w = async (col, id, v) => { if (S.role !== 'edit') { S.err = 'Somente a senha de edição grava dados.'; throw new Error(S.err); } try { await call({ a: 'put', col, id, v }); } catch (e) { S.err = 'Falha ao gravar: ' + e.message; throw e; } };
  const del = async (col, id) => { if (S.role !== 'edit') { S.err = 'Somente a senha de edição exclui dados.'; throw new Error(S.err); } try { await call({ a: 'del', col, id }); } catch (e) { S.err = 'Falha ao excluir: ' + e.message; throw e; } };
  S.putPeriod = async (k, v) => { await w('periodos', k, v); E.imp[k] = v; };
  S.delPeriod = async k => { await del('periodos', k); delete E.imp[k]; };
  S.saveCfg = async () => w('config', 'premissas', E.cfg);
  S.putDoc = async (col, id, v) => { await w(col, id, v); S[col === 'capex' ? 'capex' : col === 'iniciativas' ? 'ini' : 'log'][id] = v; };
  S.delDoc = async (col, id) => { await del(col, id); delete S[col === 'capex' ? 'capex' : 'ini'][id]; };
  S.logEvent = async (txt, extra) => { const id = Date.now().toString(36); const v = Object.assign({ em: new Date().toLocaleString('pt-BR'), txt }, extra || {}); try { await w('log', id, v); S.log[id] = v; } catch {} };
  S.save = async function (name, data, type) {
    const blob = data instanceof Blob ? data : new Blob([data], { type }); const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
  };
  window.U.S = S;
})();
