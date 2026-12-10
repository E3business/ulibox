/* Componentes de visualização (Apache ECharts + SVG). */
(function () {
  const C = U.BRAND.cores; const live = [];
  const probe = document.createElement('span'); probe.style.display = 'none';
  const css = v => { if (!probe.isConnected) document.body.appendChild(probe); probe.style.color = `var(${v})`; const c = getComputedStyle(probe).color; return c && c !== '' ? c : null; };
  const nf0 = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
  const k = v => v == null ? '—' : nf0.format(v / 1000);
  const G = {};
  G.dispose = () => { while (live.length) { const c = live.pop(); try { c.dispose(); } catch {} } };
  G.resize = () => live.forEach(c => { try { c.resize(); } catch {} });
  function base(o) {
    const ink = css('--ink') || '#0E1E2C', soft = css('--soft') || '#5B6B7A', line = css('--line') || '#DDE3E9';
    return Object.assign({ textStyle: { fontFamily: 'Outfit, Arial, sans-serif', color: soft }, color: [C.marca, C.vidro, C.acento, C.neutro, C.pos, C.neg],
      grid: { left: 52, right: 18, top: 28, bottom: 58, containLabel: false },
      tooltip: { trigger: 'axis', backgroundColor: css('--card') || '#fff', borderColor: line, textStyle: { color: ink, fontFamily: 'Outfit, Arial, sans-serif' }, valueFormatter: v => typeof v === 'number' ? 'R$ ' + k(v) + ' mil' : v },
      legend: { bottom: 0, textStyle: { color: soft }, itemWidth: 12, itemHeight: 8, icon: 'roundRect' },
      animationDuration: 400 }, o);
  }
  G.axisY = (fmt) => ({ type: 'value', axisLabel: { formatter: fmt || (v => k(v)), color: css('--soft') }, splitLine: { lineStyle: { color: css('--line') } } });
  G.axisX = (data) => ({ type: 'category', data, axisTick: { show: false }, axisLine: { lineStyle: { color: css('--line') } }, axisLabel: { color: css('--soft') } });
  G.mount = function (id, opt) {
    const el = document.getElementById(id); if (!el || !window.echarts) { if (el) el.innerHTML = '<div class="nochart">Gráfico indisponível nesta visualização.</div>'; return null; }
    const c = echarts.init(el, null, { renderer: 'canvas' }); c.setOption(base(opt)); live.push(c); return c;
  };
  G.waterfall = function (id, steps, endLabel) {
    let acc = 0; const helper = [], pos = [], neg = [], tot = [], labels = [];
    steps.forEach(([l, v], i) => { labels.push(l); if (i === 0) { helper.push(0); tot.push(v); pos.push('-'); neg.push('-'); acc = v; return; }
      const lo = Math.min(acc, acc + v); helper.push(lo); tot.push('-'); if (v >= 0) { pos.push(v); neg.push('-'); } else { neg.push(-v); pos.push('-'); } acc += v; });
    labels.push(endLabel); helper.push(Math.min(0, acc)); tot.push(Math.abs(acc)); pos.push('-'); neg.push('-');
    return G.mount(id, { legend: { show: false }, tooltip: { trigger: 'axis', formatter: p => { const i = p[0].dataIndex; const v = i === 0 ? steps[0][1] : i === steps.length ? acc : steps[i][1]; return `${labels[i]}<br><b>R$ ${k(v)} mil</b>`; } },
      xAxis: Object.assign(G.axisX(labels), { axisLabel: { interval: 0, rotate: labels.length > 7 ? 30 : 0, color: css('--soft') } }), yAxis: G.axisY(), grid: { left: 52, right: 12, top: 20, bottom: labels.length > 7 ? 70 : 34 },
      series: [{ type: 'bar', stack: 'w', data: helper, itemStyle: { color: 'transparent' }, emphasis: { disabled: true } },
        { type: 'bar', stack: 'w', data: tot, itemStyle: { color: C.marca, borderRadius: 2 } },
        { type: 'bar', stack: 'w', data: pos, itemStyle: { color: C.pos, borderRadius: 2 } },
        { type: 'bar', stack: 'w', data: neg, itemStyle: { color: C.neg, borderRadius: 2 } }] });
  };
  G.heatmap = function (id, rows, cols, vals, fmt, diverging) {
    const data = []; let mx = 0; vals.forEach((r, i) => r.forEach((v, j) => { if (v != null && isFinite(v)) { const c = diverging ? v : Math.abs(v); data.push([j, i, c, v]); mx = Math.max(mx, Math.abs(v)); } }));
    return G.mount(id, { tooltip: { trigger: 'item', formatter: p => `${rows[p.value[1]]} · ${cols[p.value[0]]}<br><b>${fmt(p.value[3])}</b>` }, legend: { show: false },
      grid: { left: 210, right: 14, top: 10, bottom: 50 }, xAxis: G.axisX(cols), yAxis: { type: 'category', data: rows, inverse: true, axisLabel: { color: css('--soft'), width: 200, overflow: 'truncate' }, axisTick: { show: false } },
      visualMap: { dimension: 2, min: diverging ? -mx : 0, max: mx || 1, calculable: false, orient: 'horizontal', left: 'center', bottom: 0, itemHeight: 120, itemWidth: 10, text: diverging ? ['acima', 'abaixo'] : ['maior', 'menor'], textStyle: { color: css('--soft') }, inRange: { color: diverging ? ['#B42318', '#F4E3E1', '#F5F7F9', '#DDEBF3', '#14557E'] : ['#F2F6F9', '#A8C8DA', '#14557E', '#08304B'] } },
      series: [{ type: 'heatmap', data, label: { show: cols.length <= 13, formatter: p => fmt(p.value[3]), fontSize: 10, color: css('--ink'), textBorderColor: css('--card') || '#fff', textBorderWidth: 2 }, encode: { x: 0, y: 1, value: 2 }, itemStyle: { borderColor: css('--card'), borderWidth: 2 } }] });
  };
  G.pareto = function (id, names, values) {
    const tot = values.reduce((a, b) => a + b, 0); let a = 0; const cum = values.map(v => +(100 * (a += v) / tot).toFixed(1));
    return G.mount(id, { grid: { left: 52, right: 42, top: 24, bottom: 96 }, xAxis: Object.assign(G.axisX(names), { axisLabel: { interval: 0, rotate: 40, color: css('--soft'), fontSize: 11 } }),
      yAxis: [G.axisY(), { type: 'value', max: 100, axisLabel: { formatter: '{value}%', color: css('--soft') }, splitLine: { show: false } }],
      tooltip: { trigger: 'axis', valueFormatter: null, formatter: p => `${p[0].name}<br>R$ ${k(p[0].value)} mil · acumulado ${p[1].value}%` },
      series: [{ type: 'bar', name: 'Valor', data: values.map((v, i) => ({ value: v, itemStyle: { color: cum[i] <= 80 || i === 0 ? C.marca : C.vidro } })), barMaxWidth: 34 },
        { type: 'line', name: '% acumulado', yAxisIndex: 1, data: cum, smooth: true, symbolSize: 5, itemStyle: { color: C.neg } }], legend: { show: false } });
  };
  G.treemap = function (id, items) {
    return G.mount(id, { tooltip: { trigger: 'item', formatter: p => `${p.name}<br><b>R$ ${k(p.value)} mil</b>` }, legend: { show: false },
      series: [{ type: 'treemap', roam: false, nodeClick: false, breadcrumb: { show: false }, width: '100%', height: '100%', top: 0, left: 0,
        label: { formatter: p => `${p.name}\nR$ ${k(p.value)} mil`, fontFamily: 'Outfit, Arial, sans-serif', fontSize: 12 }, upperLabel: { show: false },
        levels: [{ itemStyle: { borderColor: css('--card'), borderWidth: 2, gapWidth: 2 }, color: ['#08304B', '#0E4A6E', '#14557E', '#3A7CA5', '#6FA3C4', '#A8C8DA', '#C9DDE8'] }], data: items }] });
  };
  G.tornado = function (id, rows) {
    const names = rows.map(r => r[0]);
    return G.mount(id, { grid: { left: 190, right: 30, top: 20, bottom: 62 }, xAxis: G.axisY(), yAxis: { type: 'category', data: names, inverse: true, axisTick: { show: false }, axisLabel: { color: css('--soft') } },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } }, legend: { bottom: 0 },
      series: [{ name: 'Variação desfavorável', type: 'bar', stack: 't', data: rows.map(r => r[1]), itemStyle: { color: C.neg } }, { name: 'Variação favorável', type: 'bar', stack: 't', data: rows.map(r => r[2]), itemStyle: { color: C.pos } }] });
  };
  G.scatter = function (id, pts, xl, yl, xf, yf, xm, ym) {
    return G.mount(id, { grid: { left: 84, right: 24, top: 30, bottom: 46 }, legend: { show: false },
      tooltip: { trigger: 'item', formatter: p => `<b>${p.data.name}</b><br>${xl}: ${xf(p.data.value[0])}<br>${yl}: ${yf(p.data.value[1])}<br>Vendido: R$ ${k(p.data.value[2])} mil` },
      xAxis: { type: 'value', name: xl, nameLocation: 'middle', nameGap: 28, axisLabel: { formatter: xf, color: css('--soft') }, splitLine: { lineStyle: { color: css('--line') } }, scale: true },
      yAxis: { type: 'value', name: yl, nameLocation: 'middle', nameGap: 62, axisLabel: { formatter: yf, color: css('--soft') }, splitLine: { lineStyle: { color: css('--line') } }, scale: true },
      series: [{ type: 'scatter', data: pts, symbolSize: d => Math.max(18, Math.sqrt(d[2]) / 30), itemStyle: { color: C.acento, opacity: .85 }, label: { show: true, formatter: p => p.data.name, position: 'top', color: css('--ink') },
        markLine: { silent: true, symbol: 'none', lineStyle: { color: C.neutro, type: 'dashed' }, data: [{ xAxis: xm }, { yAxis: ym }], label: { show: false } } }] });
  };
  G.spark = function (vals, color) {
    const v = vals.map(x => x == null ? null : +x); const ok = v.filter(x => x != null); if (ok.length < 2) return '';
    const mn = Math.min(...ok), mx = Math.max(...ok), W = 120, H = 30; const sx = i => (i / (v.length - 1)) * W, sy = x => H - 3 - ((x - mn) / ((mx - mn) || 1)) * (H - 6);
    let d = ''; v.forEach((x, i) => { if (x == null) return; d += (d ? 'L' : 'M') + sx(i).toFixed(1) + ' ' + sy(x).toFixed(1); });
    return `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" fill="none" stroke="${color || C.acento}" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
  };
  G.bullet = function (real, meta, max, good) {
    const pct = x => Math.max(0, Math.min(100, x / max * 100)); const col = good == null ? C.neutro : good ? C.pos : C.neg;
    return `<div class="bullet"><div class="bq" style="width:${pct(max * .6)}%"></div><div class="bq2" style="width:${pct(max * .9)}%"></div><div class="bv" style="width:${real == null ? 0 : pct(real)}%;background:${col}"></div><div class="bm" style="left:${pct(meta)}%"></div></div>`;
  };
  window.U.G = G;
})();
