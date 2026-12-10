/* Regras de negócio: favorabilidade, objetivos e insights rastreáveis. */
(function () {
  const E = U.E, A = U.ACCOUNTS;
  const R = {};
  R.isCost = k => A.costLike.includes(k);
  /* variação de um valor contra uma referência, com o sinal certo para custo */
  R.var = function (k, a, b) {
    if (a == null || b == null || !isFinite(a) || !isFinite(b) || b === 0) return { abs: a != null && b != null ? a - b : null, pct: null, fav: null };
    const cost = R.isCost(k); const pct = cost ? Math.abs(a) / Math.abs(b) - 1 : (a - b) / Math.abs(b);
    const fav = Math.abs(a - b) < 0.5 ? null : a >= b; return { abs: a - b, pct, fav };
  };
  /* objetivos financeiros que existem no planejamento (nenhum é inventado) */
  R.objectives = function () {
    const N = E.seed.names; const y = 2027; const m = E.lastReal(y); const ks = E.months(y, 'ytd', Math.max(m, 1));
    const fy = E.agg(E.months(y, 'ano', 12), 'fc'), fb = E.agg(E.months(y, 'ano', 12), 'bud'); const ytdR = m ? E.agg(ks, 'real') : null, ytdB = m ? E.agg(ks, 'bud') : null; const cs = E.cash(y);
    const metaVend = E.seed.metas.reduce((a, r) => a + r.meta, 0);
    return [
      { obj: 'Crescer o faturamento', kpi: 'Receita bruta 2027', meta: fb.R01, real: ytdR?.R01 ?? null, metaYtd: ytdB?.R01 ?? null, tend: fy.R01, fmt: 'brl', fonte: 'Orçamento 2027 (cenário Base) e planilha de metas' },
      { obj: 'Margem líquida dos sócios', kpi: 'Margem líquida', meta: N.MG_LL_ALVO, real: ytdR?.ML ?? null, metaYtd: N.MG_LL_ALVO, tend: fy.ML, fmt: 'pct', fonte: 'Premissa MG_LL_ALVO (meta dos sócios)' },
      { obj: 'Resultado operacional', kpi: 'EBITDA', meta: fb.EBITDA, real: ytdR?.EBITDA ?? null, metaYtd: ytdB?.EBITDA ?? null, tend: fy.EBITDA, fmt: 'brl', fonte: 'Orçamento 2027' },
      { obj: 'Preservar a liquidez', kpi: 'Saldo de caixa ≥ saldo mínimo', meta: N.SALDO_MIN, real: m ? cs[m - 1].sf : null, metaYtd: N.SALDO_MIN, tend: Math.min(...cs.map(c => c.sf)), fmt: 'brl', fonte: 'Premissa SALDO_MIN; fluxo de caixa', tendLab: 'menor saldo previsto' },
      { obj: 'Metas comerciais', kpi: 'Vendido pelos 4 vendedores', meta: metaVend, real: m ? E.seed.metas.slice(0, m).reduce((a, r) => a + (sumVend(r.m) ?? 0), 0) : null, metaYtd: m ? E.seed.metas.slice(0, m).reduce((a, r) => a + r.meta, 0) : null, tend: null, fmt: 'brl', fonte: 'Planilha de metas mês a mês' },
      { obj: 'Eficiência comercial', kpi: 'Conversão orçamento → pedido', meta: N.CONV27, real: null, metaYtd: N.CONV27, tend: null, fmt: 'pct', fonte: 'Premissa CONV27 (funil)', nd: 'Requer orçamentos e pedidos do mês na importação' },
      { obj: 'Eficiência comercial', kpi: 'Ticket médio', meta: N.TICKET27, real: null, metaYtd: N.TICKET27, tend: null, fmt: 'brl0', fonte: 'Premissa TICKET27 (funil)', nd: 'Requer pedidos do mês na importação' }
    ];
  };
  function sumVend(k) { const v = E.imp[k]?.vendas; if (!v) return null; return ['Gustavo','Amarildo','Tiago','Lucas'].reduce((a, n) => a + (+v[n] || 0), 0); }
  R.sumVend = sumVend;
  /* insights: regras transparentes; cada um aponta os indicadores de origem */
  R.insights = function (f) {
    const y = 2027, m = E.lastReal(y); const yk = E.months(y, 'ano', 12); const fy = E.agg(yk, 'fc'), fb = E.agg(yk, 'bud'); const y26 = E.agg(E.months(2026, 'ano', 12), 'fc'); const cs = E.cash(y);
    const N = E.seed.names; const out = []; const add = (sev, tema, titulo, diag, imp, inv, dir, origem) => out.push({ sev, tema, titulo, diag, imp, inv, dir, origem });
    const gR = fy.R01 / y26.R01 - 1;
    if (fy.ML < y26.ML) add('alta', 'Margens', 'Margem líquida menor que em 2026', `A margem líquida passa de ${f.pc(y26.ML)} (2026) para ${f.pc(fy.ML)} (2027${m ? ' forecast' : ' orçado'}), mesmo com receita ${f.pc(gR)} maior.`, `Diferença de ${f.brl(fy.RL * (y26.ML - fy.ML))} no lucro, comparando com a margem de 2026.`, 'Juros do Pronampe (que quase não existiam em 2026), comissão em conta própria (5% contra 4,5% em 2026) e taxas de cartão orçadas.', 'Acompanhar mês a mês comissão, cartão e juros; avaliar amortização antecipada do Pronampe.', ['ML 2026', 'ML 2027', 'F01', 'D12', 'D13']);
    const gap = fb.RL * N.MG_LL_ALVO - fb.LL; if (gap > 0) add('alta', 'Metas', 'Orçamento abaixo da meta de margem dos sócios', `O lucro orçado (${f.brl(fb.LL)}, ${f.pc(fb.ML)}) fica abaixo da meta de ${f.pc(N.MG_LL_ALVO)}.`, `Faltam ${f.brl(gap)} no ano.`, 'Quais contas têm espaço para redução e qual receita adicional é viável.', 'Usar a aba Forecast e Cenários para testar combinações de receita e custo que fechem a diferença.', ['LL orçado', 'MG_LL_ALVO']);
    const low = cs.filter(c => c.sf < c.smin); if (low.length) add(low.some(c => c.sf < 0) ? 'alta' : 'media', 'Liquidez', 'Caixa abaixo do saldo mínimo', `${low.length} ${low.length > 1 ? 'meses' : 'mês'} abaixo de ${f.brl(cs[0].smin)}: ${low.map((c, i) => E.M3[cs.indexOf(c)]).join(', ')}.`, `Falta máxima de ${f.brl(Math.max(...low.map(c => c.smin - c.sf)))}.`, 'Concentração de pagamentos (rescisões, Simples, folha) e calendário de recebimentos.', 'Antecipar agenda de cartões ou postergar despesas não essenciais nesses meses.', ['Saldo final', 'SALDO_MIN']);
    const jur = -fy.F01; add(jur / fy.EBITDA > 0.25 ? 'alta' : 'media', 'Dívida', 'Juros consomem parte relevante do EBITDA', `Juros de ${f.brl(jur)} no ano, ${f.pc(jur / fy.EBITDA)} do EBITDA.`, `A dívida cai só ${f.brl(E.seed.debt_ini - cs[11].d_saldo)} em 2027.`, 'Custo do Pronampe (Selic + 0,48% a.m.) frente ao rendimento do caixa.', 'Avaliar amortização antecipada com sobras do 2º semestre.', ['F01', 'Saldo da dívida']);
    const vc = -(fy.D12 + fy.D13) / fy.R01; add('media', 'Custos variáveis', 'Comissões e cartão somam parcela relevante da receita', `Comissões ${f.brl(-fy.D12)} e taxas de cartão ${f.brl(-fy.D13)}: ${f.pc(vc)} da receita.`, `Cada 1 p.p. a menos vale ${f.brl(fy.R01 * 0.01)} por ano.`, 'Mix de pagamento (boleto/PIX × cartão parcelado) e atingimento de meta por vendedor.', 'Incentivar boleto/PIX à vista e débito; acompanhar o custo por forma de pagamento.', ['D12', 'D13', 'PCT_CARTAO', 'MDR']);
    const pmr = E.seed.giro['PMR – prazo médio de recebimento (dias)'][12]; add('media', 'Capital de giro', 'Prazo de recebimento longo', `Prazo médio de recebimento de ${f.n0(pmr)} dias em dezembro; necessidade de capital de giro de ${f.brl(E.seed.giro['(=) NECESSIDADE DE CAPITAL DE GIRO (NCG)'][12])}.`, `Cada 10 dias a menos liberam cerca de ${f.brl(fy.R01 / 36)} de caixa.`, 'Política de parcelamento direto (até 10 meses) e de entrada.', 'Rever condições de parcelamento e entrada mínima.', ['PMR', 'NCG']);
    const v = E.seed.vend.filter(x => ['Gustavo','Amarildo','Tiago'].includes(x[0])); const tot = v.reduce((a, x) => a + x[7], 0); const top2 = (v[0][7] + v[1][7]) / tot;
    add('media', 'Comercial', 'Venda concentrada em dois vendedores', `Gustavo e Amarildo fizeram ${f.pc(top2)} das vendas dos vendedores em 2026. A meta 2027 é igual para os quatro (${f.brl(6050000 / 4)} cada).`, `Tiago e Lucas juntos têm meta de ${f.brl(6050000 / 2)}; no ritmo de 2026, o Tiago vende cerca de ${f.brl((tot - v[0][7] - v[1][7]) * 1.2)} por ano. A diferença (${f.brl(6050000 / 2 - (tot - v[0][7] - v[1][7]) * 1.2)}) depende da rampa do Lucas e da evolução do Tiago.`, 'Rampa do Lucas (novo) e conversão do Tiago (25% contra 47% do Gustavo).', 'Acompanhar conversão e ticket por vendedor todo mês; plano de desenvolvimento para Tiago e Lucas.', ['Vendido por vendedor', 'Conversão', 'Meta individual']);
    if (m) {
      const ytdR = E.agg(E.months(y, 'ytd', m), 'real'), ytdB = E.agg(E.months(y, 'ytd', m), 'bud');
      const devs = U.ACCOUNTS.base.filter(c => c !== 'R01').map(c => [c, ytdR[c] - ytdB[c]]).sort((a, b) => a[1] - b[1]);
      const w = devs[0]; if (w && w[1] < -1000) add('alta', 'Orçamento', `Maior desvio desfavorável: ${E.seed.labels[w[0]]}`, `Até ${E.M3[m - 1]}, ${f.brl(-w[1])} acima do orçado.`, `Reduz o resultado acumulado no mesmo valor.`, 'Lançamentos do mês (pontuais ou recorrentes) e classificação das contas.', 'Confirmar se é pontual; se recorrente, revisar o forecast.', [w[0]]);
      const rr = ytdR.R01 / ytdB.R01; if (rr < 0.95) add('alta', 'Metas', 'Receita abaixo do orçado', `Receita acumulada ${f.pc(rr)} do orçado.`, `Faltam ${f.brl(ytdB.R01 - ytdR.R01)} até ${E.M3[m - 1]}.`, 'Funil (orçamentos, conversão, ticket) por vendedor.', 'Revisar o forecast dos meses seguintes e as ações comerciais.', ['R01 realizado', 'R01 orçado']);
      const pesR = -ytdR.PESSOAL / ytdR.R01, pesB = -ytdB.PESSOAL / ytdB.R01; if (pesR > pesB + 0.01) add('media', 'Eficiência', 'Pessoal acima do previsto sobre a receita', `Pessoal ${f.pc(pesR)} da receita contra ${f.pc(pesB)} orçado.`, `${f.brl((pesR - pesB) * ytdR.R01)} a mais no acumulado.`, 'Horas extras, contratações e comissões.', 'Revisar quadro e produtividade.', ['C03', 'D01', 'D02', 'D03']);
    } else add('info', 'Orçamento', 'Sem realizado de 2027 ainda', 'Os indicadores mostram o orçamento. Desvios, rankings de execução e tendências aparecem após a primeira importação mensal.', '—', '—', 'Importar o fechamento de janeiro na Gestão de Dados.', ['Meses importados']);
    const ord = { alta: 0, media: 1, info: 2 }; return out.sort((a, b) => ord[a.sev] - ord[b.sev]);
  };
  window.U.R = R;
})();
