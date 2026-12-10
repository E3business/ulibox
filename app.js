/* Navegação, filtros globais, modo apresentação e inicialização. */
(function () {
  const E = U.E, S = U.S, V = U.V, G = U.G;
  const $ = s => document.querySelector(s);
  const MODS = [
    ['overview', 'Executive Overview', 'Cockpit do período: resultado, caixa, investimentos e retorno, com orçado, desvio e tendência.', 1],
    ['dre', 'DRE Gerencial', 'Receita pelo vendido, despesas pelo pago. Vertical, horizontal, ponte do EBITDA e mapa de calor.', 1],
    ['caixa', 'Fluxo de Caixa', 'Liquidez e geração de caixa em 2027: operacional, investimentos e financiamentos.', 0],
    ['orcado', 'Orçado vs. Realizado', 'Execução do orçamento 2027, desvios por conta e gap para o ano. O orçamento original fica preservado.', 0],
    ['rentab', 'Rentabilidade e Eficiência', 'Margens, ponto de equilíbrio, alavancagem, produtividade e retorno sobre o capital.', 1],
    ['comercial', 'Performance Comercial', 'Ranking dos vendedores, metas, comissões e funil.', 0],
    ['capex', 'CAPEX e Investimentos', 'Carteira de investimentos, cronograma, impacto no caixa, payback e retorno.', 0],
    ['cenarios', 'Forecast e Cenários', 'Simulador de premissas e sensibilidade. Não altera a base.', 0],
    ['estrategia', 'Planejamento Estratégico', 'Objetivos financeiros de 2027 e acompanhamento das iniciativas.', 0],
    ['insights', 'Central de Insights', 'Diagnóstico, impacto, investigação e direcionamento, com rastreabilidade.', 0],
    ['dados', 'Gestão de Dados', 'Importação mensal, validação, versões, backup e exportação.', 0]];
  const app = { state: { y: 2027, per: 'ano', m: 12 } }; U.app = app;
  const cur = () => { const h = location.hash.slice(1); return MODS.some(m => m[0] === h) ? h : 'overview'; };
  app.modal = (h, bind) => { $('#modalBody').innerHTML = h; $('#modal').classList.add('on'); const no = $('#mNo'); if (no) no.onclick = app.closeModal; bind && bind(); const f = $('#modalBody input,#modalBody button'); f && f.focus(); };
  app.closeModal = () => $('#modal').classList.remove('on');
  function fillMonths() { const y = app.state.y; $('#fMes').innerHTML = E.M3.map((m, i) => `<option value="${i + 1}">${m}${E.isReal(E.key(y, i + 1)) ? '' : ' · orçado'}</option>`).join(''); $('#fMes').value = String(app.state.m); }
  app.render = function () {
    if (!E.seed) return; G.dispose(); const p = cur(); const md = MODS.find(m => m[0] === p);
    $('#ptitle').textContent = md[1]; $('#plead').textContent = md[2];
    document.querySelectorAll('#menu a').forEach(a => a.dataset.p === p ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    $('#filters').classList.toggle('off', !md[3]);
    const s = app.state; s.ks = E.months(s.y, s.per, s.m);
    try { V[p](s); } catch (e) { console.error(e); $('#view').innerHTML = `<div class="notice neg">Erro ao montar o módulo: ${V.esc(e.message)}</div>`; }
    const n = Object.keys(E.imp).length; $('#foot').innerHTML = `${V.esc(E.seed.fonte)}<br>${S.role === 'edit' ? 'Acesso de edição' : 'Acesso de consulta'} · <button class="lk" id="sair">sair</button> · ${n ? n + (n > 1 ? ' meses importados' : ' mês importado') : 'sem realizado 2027'}`;
    const sb = document.getElementById('sair'); if (sb) sb.onclick = S.logout;
    window.scrollTo({ top: 0 });
  };
  function boot() {
    $('#menu').innerHTML = MODS.map((m, i) => `<a href="#${m[0]}" data-p="${m[0]}" title="${m[1]}"><span class="n">${String(i + 1).padStart(2, '0')}</span><span class="l">${m[1]}</span></a>`).join('');
    $('#fAno').innerHTML = '<option>2026</option><option>2027</option>'; $('#fAno').value = '2027'; $('#fPer').value = 'ano';
    $('#fAno').onchange = e => { app.state.y = +e.target.value; const lr = E.lastReal(app.state.y); app.state.m = lr || 12; fillMonths(); app.render(); };
    $('#fPer').onchange = e => { app.state.per = e.target.value; app.render(); };
    $('#fMes').onchange = e => { app.state.m = +e.target.value; app.render(); };
    $('#tgl').onclick = () => { document.body.classList.toggle('mini'); try { localStorage.setItem('ub_mini', document.body.classList.contains('mini') ? '1' : '0'); } catch {} setTimeout(G.resize, 220); };
    try { if (localStorage.getItem('ub_mini') === '1') document.body.classList.add('mini'); } catch {}
    $('#pres').onclick = async () => { document.body.classList.toggle('present'); if (document.body.classList.contains('present')) { try { await document.documentElement.requestFullscreen(); } catch {} } else { try { await document.exitFullscreen(); } catch {} } setTimeout(G.resize, 250); };
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) document.body.classList.remove('present'); setTimeout(G.resize, 250); });
    $('#modal').addEventListener('click', e => { if (e.target.id === 'modal') app.closeModal(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') app.closeModal(); if (document.body.classList.contains('present') && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { const i = MODS.findIndex(m => m[0] === cur()); const j = (i + (e.key === 'ArrowRight' ? 1 : -1) + MODS.length) % MODS.length; location.hash = MODS[j][0]; } });
    window.addEventListener('hashchange', app.render); window.addEventListener('resize', () => { clearTimeout(app._rt); app._rt = setTimeout(G.resize, 150); });
  }
  boot();
  fetch('data.json').then(r => { if (!r.ok) throw new Error('data.json ' + r.status); return r.json(); }).then(async d => {
    E.seed = d; await S.init(); app.state.m = E.lastReal(app.state.y) || 12; fillMonths(); app.render();
  }).catch(e => { $('#view').innerHTML = `<div class="notice neg">Não foi possível carregar a base: ${V.esc(e.message)}</div>`; });
})();
