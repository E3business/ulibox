/* Configuração de marca e estrutura financeira.
   Para replicar a plataforma para outra empresa, troque este arquivo, o logo em assets/ e o data.json. */
window.U = window.U || {};
U.BRAND = {
  empresa: 'Ulibox',
  produto: 'Inteligência Financeira 2027',
  logo: 'logo.png',
  cores: { marca: '#08304B', marca2: '#0E4A6E', vidro: '#A8C8DA', acento: '#14557E', pos: '#1E7F4F', neg: '#B42318', atencao: '#9A6B00', neutro: '#8A99A8' },
  fonte: 'Outfit',
  moeda: 'BRL',
  cenarioAcompanhado: 'Base',
  metas: { margemSocios: { Conservador: 0.04, Base: 0.08, Otimista: 0.12 }, receita: { Conservador: 5500000, Base: 6050000, Otimista: 6600000 } }
};
/* Plano de contas gerencial: código, rótulo vem do data.json; grupo e natureza ficam aqui. */
U.ACCOUNTS = {
  base: ['R01','DED01','C01','C02','C03','D01','D02','D03','D04','D05','D06','D07','D08','D09','D10','D11','D12','D13','DA01','F01','F02','IR01'],
  groups: [
    { k: 'R01', t: 'line' }, { k: 'DED01', t: 'line' }, { k: 'RL', t: 'tot', lab: '(=) Receita líquida' },
    { k: 'G_CT', t: 'grp', lab: '(–) Custos diretos', ch: ['C01','C02','C03'] }, { k: 'LB', t: 'tot', lab: '(=) Lucro bruto' }, { k: 'MB', t: 'pct', lab: 'Margem bruta' },
    { k: 'G_PES', t: 'grp', lab: '(–) Pessoal e sócios', ch: ['D01','D02','D03'] },
    { k: 'G_COM', t: 'grp', lab: '(–) Comerciais, logística, comissões e cartão', ch: ['D04','D07','D12','D13'] },
    { k: 'G_ADM', t: 'grp', lab: '(–) Administrativas e ocupação', ch: ['D05','D06','D08','D09','D10'] },
    { k: 'D11', t: 'line' }, { k: 'DT', t: 'tot', lab: '(=) Total de despesas operacionais' },
    { k: 'EBITDA', t: 'tot', lab: '(=) EBITDA' }, { k: 'MEB', t: 'pct', lab: 'Margem EBITDA' }, { k: 'DA01', t: 'line' },
    { k: 'G_RF', t: 'grp', lab: '(±) Resultado financeiro', ch: ['F01','F02'] }, { k: 'IR01', t: 'line' },
    { k: 'LL', t: 'tot', lab: '(=) Lucro líquido' }, { k: 'ML', t: 'pct', lab: 'Margem líquida' }
  ],
  variable: ['C01','C02','D11','D12','D13'],
  costLike: ['DED01','C01','C02','C03','D01','D02','D03','D04','D05','D06','D07','D08','D09','D10','D11','D12','D13','DA01','F01','F02','IR01','CT','DT','G_CT','G_PES','G_COM','G_ADM','G_RF','RF','CUSTOS','FIX']
};
