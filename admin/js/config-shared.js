/**
 * CARTOON LANCHES — Painel Administrativo
 * Leitura/escrita das configurações e do catálogo salvos no navegador.
 * As mesmas chaves de localStorage são lidas pelo index.html público —
 * qualquer alteração de formato aqui precisa ser espelhada lá também.
 */

window.CartoonConfig = (function () {
  const KEY = 'cartoonlanches_config';
  const PADRAO = { nome: 'Cartoon Lanches', whatsapp: '5562986180709', impressaoAutomatica: true };

  function carregar() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return { ...PADRAO };
      const parsed = JSON.parse(raw);
      return {
        nome: parsed?.nome || PADRAO.nome,
        whatsapp: parsed?.whatsapp || PADRAO.whatsapp,
        impressaoAutomatica: parsed?.impressaoAutomatica !== false,
      };
    } catch {
      return { ...PADRAO };
    }
  }

  function salvar(cfg) {
    try {
      localStorage.setItem(KEY, JSON.stringify(cfg));
    } catch (e) {
      console.warn('Não foi possível salvar as configurações:', e);
    }
  }

  function limpar() {
    try { localStorage.removeItem(KEY); } catch {}
  }

  return { carregar, salvar, limpar, PADRAO };
})();

window.CartoonCatalogo = (function () {
  const KEY = 'cartoonlanches_catalogo';

  const PADRAO = {
    'list-lanches': [
      { nome: 'Misto Quente',              preco: 15, ing: 'Presunto • Queijo' },
      { nome: 'Bauru',                     preco: 16, ing: 'Presunto • Queijo • Tomate • Alface' },
      { nome: 'Bauru Especial',            preco: 18, ing: 'Presunto • Queijo • Salsicha • Tomate • Alface • Milho' },
      { nome: 'Cartoon X Americano',       preco: 20, ing: 'Presunto • Queijo • Salsicha • Ovo • Tomate • Alface • Milho • Abacaxi • Batata Palha' },
      { nome: 'Cartoon X Simples',         preco: 22, ing: 'Hambúrguer • Presunto • Queijo • Salsicha • Tomate • Alface • Milho • Abacaxi • Batata Palha' },
      { nome: 'Cartoon X Especial',        preco: 24, ing: 'Hambúrguer • Presunto • Queijo • Salsicha • Ovo • Tomate • Alface • Milho • Abacaxi • Batata Palha' },
      { nome: 'Cartoon X Bacon',           preco: 26, ing: 'Hambúrguer • Presunto • Queijo • Salsicha • Bacon • Tomate • Alface • Milho • Abacaxi • Batata Palha' },
      { nome: 'Cartoon X Tudo',            preco: 28, ing: 'Hambúrguer • Presunto • Queijo • Salsicha • Bacon • Ovo • Tomate • Alface • Milho • Abacaxi • Batata Palha' },
      { nome: 'Cartoon X A Moda',          preco: 32, ing: '2 Hambúrgueres • 2 Ovos • Presunto • Queijo • Salsicha • Bacon • Tomate • Alface • Milho • Abacaxi • Batata Palha' },
      { nome: 'Cartoon X Frango',          preco: 24, ing: 'Filé de Frango • Presunto • Queijo • Salsicha • Ovo • Tomate • Alface • Milho • Abacaxi • Batata Palha' },
      { nome: 'Cartoon X Frango Simples',  preco: 22, ing: 'Filé de Frango • Presunto • Queijo • Salsicha • Tomate • Alface • Milho • Abacaxi • Batata Palha' },
      { nome: 'Cartoon X Frango Especial', preco: 28, ing: 'Filé de Frango • Presunto • Queijo • Salsicha • Bacon • Ovo • Tomate • Alface • Milho • Abacaxi • Batata Palha' },
      { nome: 'Cartoon A Moda Frango',     preco: 32, ing: '2 Filés de Frango • 2 Ovos • Presunto • Queijo • Salsicha • Bacon • Tomate • Alface • Milho • Abacaxi • Batata Palha' },
    ],
    'list-cremes': [
      { nome: 'Creme de Maracujá', preco: 15 },
      { nome: 'Creme de Morango',  preco: 15 },
      { nome: 'Creme de Acerola',  preco: 15 },
      { nome: 'Creme de Cupuaçu',  preco: 15 },
      { nome: 'Creme de Abacaxi',  preco: 15 },
      { nome: 'Creme de Cajá',     preco: 15 },
      { nome: 'Açaí',              preco: 15 },
    ],
    'list-sucos': [
      { nome: 'Suco de Maracujá', preco: 12 },
      { nome: 'Suco de Morango',  preco: 12 },
      { nome: 'Suco de Acerola',  preco: 12 },
      { nome: 'Suco de Cupuaçu',  preco: 12 },
      { nome: 'Suco de Abacaxi',  preco: 12 },
      { nome: 'Suco de Cajá',     preco: 12 },
      { nome: 'Suco de Uva',      preco: 12 },
    ],
    'list-refri': [
      { nome: 'Refrigerante Lata',     preco: 7  },
      { nome: 'Refrigerante 1 Litro',  preco: 10 },
      { nome: 'Refrigerante 2 Litros', preco: 15 },
    ],
  };

  const CATEGORIAS = [
    { id: 'list-lanches', nome: '🍔 Lanches' },
    { id: 'list-cremes',  nome: '🍨 Cremes' },
    { id: 'list-sucos',   nome: '🥤 Sucos Naturais' },
    { id: 'list-refri',   nome: '🥤 Refrigerantes' },
  ];

  function padraoClone() {
    return JSON.parse(JSON.stringify(PADRAO));
  }

  function carregar() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return null;
      return parsed;
    } catch {
      return null;
    }
  }

  function salvar(catalogo) {
    try {
      localStorage.setItem(KEY, JSON.stringify(catalogo));
      return true;
    } catch (e) {
      console.warn('Não foi possível salvar o catálogo:', e);
      return false;
    }
  }

  function limpar() {
    try { localStorage.removeItem(KEY); } catch {}
  }

  return { carregar, salvar, limpar, padraoClone, CATEGORIAS };
})();
