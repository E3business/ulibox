/* Motor de cálculo financeiro: puro, sem interface. */
(function () {
  const A = U.ACCOUNTS;
  const M3 = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
  const key = (y, m) => `${y}-${String(m).padStart(2, '0')}`;
  const lab = k => { const [y, m] = k.split('-'); return M3[+m - 1] + '/' + y.slice(2); };
  const E = { M3, key, lab, seed: null, imp: {}, cfg: {} };

  E.compute = function (b) {
    if (!b) return null; const o = {}; A.base.forEach(c => o[c] = +b[c] || 0);
    o.RL = o.R01 + o.DED01; o.CT = o.C01 + o.C02 + o.C03; o.LB = o.RL + o.CT;
    o.DT = ['D01','D02','D03','D04','D05','D06','D07','D08','D09','D10','D11','D12','D13'].reduce((s, c) => s + o[c], 0);
    o.EBITDA = o.LB + o.DT; o.EBIT = o.EBITDA + o.DA01; o.RF = o.F01 + o.F02; o.LAIR = o.EBIT + o.RF; o.LL = o.LAIR + o.IR01;
    o.G_CT = o.CT; o.G_PES = o.D01 + o.D02 + o.D03; o.G_COM = o.D04 + o.D07 + o.D12 + o.D13; o.G_ADM = o.D05 + o.D06 + o.D08 + o.D09 + o.D10; o.G_RF = o.RF;
    o.VAR = A.variable.reduce((s, c) => s + o[c], 0); o.MC = o.RL + o.VAR; o.FIX = o.C03 + o.DT - o.D11 - o.D12 - o.D13; o.CUSTOS = o.CT + o.DT;
    o.PESSOAL = o.C03 + o.D01 + o.D02 + o.D03;
    const d = (a, b) => b ? a / b : null;
    o.MB = d(o.LB, o.RL); o.MEB = d(o.EBITDA, o.RL); o.ML = d(o.LL, o.RL); o.MCP = d(o.MC, o.R01);
    o.PE = o.MCP > 0 ? -o.FIX / o.MCP : null; o.MS = o.PE != null && o.R01 ? 1 - o.PE / o.R01 : null;
    return o;
  };
  E.sum = function (list) { const s = {}; let n = 0; list.forEach(b => { if (!b) return; n++; A.base.forEach(c => s[c] = (s[c] || 0) + (+b[c] || 0)); }); return n ? s : null; };
  E.realB = k => E.imp[k]?.dre || E.seed.real[k] || null;
  E.budB = k => E.seed.budget[k] || null;
  E.fcB = k => E.realB(k) || E.budB(k);
  E.isReal = k => !!(E.imp[k]?.dre) || !!E.seed.real[k];
  E.status = k => E.imp[k]?.dre ? 'realizado' : (E.seed.status[k] === 'real' ? 'realizado' : E.seed.status[k] === 'parcial' ? 'parcial' : E.seed.status[k] === 'estimado' ? 'estimado' : (E.seed.budget[k] ? 'orçado' : '—'));
  const src = s => s === 'real' ? E.realB : s === 'bud' ? E.budB : E.fcB;
  E.agg = function (ks, s) { const f = src(s); const p = ks.map(f); if (!ks.length || p.some(x => !x)) return null; return E.compute(E.sum(p)); };
  E.months = function (y, per, m) {
    const r = []; const add = (a, b) => { for (let i = a; i <= b; i++) r.push(key(y, i)); };
    if (per === 'mes') add(m, m); else if (per === 'tri') { const q = Math.floor((m - 1) / 3) * 3 + 1; add(q, q + 2); }
    else if (per === 'sem') { const s = m <= 6 ? 1 : 7; add(s, s + 5); } else if (per === 'ytd') add(1, m);
    else if (per === 'ltm') { let yy = y, mm = m; for (let i = 0; i < 12; i++) { r.unshift(key(yy, mm)); mm--; if (mm < 1) { mm = 12; yy--; } } }
    else add(1, 12); return r;
  };
  E.shiftY = (ks, d) => ks.map(k => key(+k.slice(0, 4) + d, +k.slice(5)));
  E.prev = function (ks) { const n = ks.length; let [y, m] = ks[0].split('-').map(Number); const o = []; for (let i = 0; i < n; i++) { m--; if (m < 1) { m = 12; y--; } o.unshift(key(y, m)); } return o; };
  E.lastReal = function (y) { for (let m = 12; m >= 1; m--) if (E.isReal(key(y, m))) return m; return 0; };
  E.series = (y, s, f) => M3.map((_, i) => { const b = src(s)(key(y, i + 1)); return b ? f(E.compute(b)) : null; });
  E.revOnly = k => { const b = E.fcB(k); return b ? +b.R01 : (E.seed.rev_hist[k] ?? null); };

  /* Fluxo de caixa: realizado importado substitui o orçado mês a mês; o saldo encadeia. */
  E.cash = function (y) {
    if (y !== 2027) return null; const out = []; let si = null;
    for (let m = 1; m <= 12; m++) {
      const k = key(y, m); const b = E.seed.cash_budget[k]; const im = E.imp[k]?.caixa; const r = { ...b, real: !!im, capexPlat: 0 };
      if (im) Object.keys(im).forEach(c => { if (c in r || c === 'recebimentos') r[c] = +im[c]; });
      if (si != null && !(im && im.si != null)) r.si = si;
      if (!(im && im.sf != null)) {
        r.totent = (im && im.recebimentos != null) ? +im.recebimentos : r.boletos + r.cartoes + r.dez26 + r.vendas;
        r.totsai = r.forn + r.frete + r.folha + r.prolab + r.demais + r.simples + r.tarifas;
        r.opger = r.totent + r.totsai; r.fcl = r.opger + r.capex; r.totfin = r.juros + r.amort + r.distrib + r.aporte; r.ger = r.fcl + r.totfin; r.sf = r.si + r.ger;
      } else { r.ger = r.sf - r.si; }
      si = r.sf; out.push(r);
    }
    return out;
  };
  /* CAPEX cadastrado na plataforma: cronograma mensal de desembolso (não altera o orçamento original). */
  E.capexSchedule = function (items, shift) {
    const s = Array(12).fill(0); (items || []).forEach(it => {
      if (it.status === 'cancelado') return; const v = +it.valor || 0, n = Math.max(1, +it.parc || 1); let m0 = (+it.mes || 1) + (it.status === 'realizado' ? 0 : (shift || 0));
      for (let i = 0; i < n; i++) { const m = m0 + i; if (m >= 1 && m <= 12) s[m - 1] += v / n; }
    }); return s;
  };
  /* Simulador anual calibrado no orçamento Base: com os valores padrão reproduz exatamente o orçamento. */
  E.simBase = function () {
    const ks = E.months(2027, 'ano', 12); const b = E.compute(E.sum(ks.map(E.budB))); const r26 = E.compute(E.sum(E.months(2026, 'ano', 12).map(E.fcB))).R01;
    const cs = E.cash(2027); const g = E.seed.giro; const N = E.seed.names;
    return { b, r26, cs, pmr: g['PMR – prazo médio de recebimento (dias)'][12], ncg: g['(=) NECESSIDADE DE CAPITAL DE GIRO (NCG)'][12], meta: N.META_ANO || 6050000, piso: (N.PISO_COM || 3500) * (N.N_VEND || 4) * 12, smin: cs[0].smin };
  };
  E.simulate = function (p, B) {
    B = B || E.simBase(); const b = B.b; const R = B.r26 * (1 + p.g); const k = R / b.R01;
    const comRate = R >= B.meta * 1.2 - 1 ? 0.06 : R >= B.meta - 1 ? 0.05 : 0.04;
    const o = {}; o.R01 = R; o.DED01 = b.DED01 * k; o.C01 = -R * p.mat; o.C02 = b.C02 * k; o.D11 = b.D11 * k; o.D13 = b.D13 * k;
    o.D12 = -Math.max(B.piso, comRate * R); if (p.com != null) o.D12 = -R * p.com;
    const folha = (b.C03 + b.D01) * (1 + p.folha); o.C03 = folha * (b.C03 / (b.C03 + b.D01)); o.D01 = folha - o.C03;
    ['D02','D03','D04','D05','D06','D07','D08','D09','D10'].forEach(c => o[c] = b[c] * (1 + p.fix));
    o.DA01 = b.DA01 - (p.capex || 0) / 5 / 2; o.F01 = b.F01; o.F02 = b.F02; o.IR01 = b.IR01;
    const r = E.compute(o);
    const dRes = (r.LL - b.LL) - (r.DA01 - b.DA01);
    const pmr = B.pmr + (p.dPmr || 0); const dNcg = R / 360 * pmr - b.R01 / 360 * B.pmr - (-r.C01 / 360 * (p.dPmp || 0));
    const path = B.cs.map((c, i) => c.sf + (dRes - dNcg) * (i + 1) / 12 - (p.capexSched ? p.capexSched.slice(0, i + 1).reduce((a, x) => a + x, 0) : (p.capex || 0) * (i + 1) / 12));
    r.sf = path[11]; r.path = path; r.minSaldo = Math.min(...path); r.necessidade = Math.max(0, B.smin - r.minSaldo); r.ger = r.sf - B.cs[0].si; r.comRate = comRate; r.dNcg = dNcg;
    return r;
  };
  E.simDefaults = function (B) { B = B || E.simBase(); const b = B.b; return { g: b.R01 / B.r26 - 1, mat: -b.C01 / b.R01, folha: 0, fix: 0, capex: 0, dPmr: 0, dPmp: 0, com: null }; };
  window.U.E = E;
})();
