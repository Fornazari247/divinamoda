(function(){
  const S = window.DivinoStore;
  const CART_KEY = 'ds4_carrinho';
  const CART_TTL = 24 * 60 * 60 * 1000;
  let catF = 'Todos';
  let brandF = 'Todas';
  let brandPanelOpen = true;
  let modalProdId = null;
  let carrinho = carregarCarrinho();

  function byId(id){return document.getElementById(id);}
  function produtos(){return S.getProducts();}
  function hasOptions(p){return (p.tamanhos && p.tamanhos.length) || (p.cores && p.cores.length) || (p.variacoes && p.variacoes.length);}
  function cartKey(item){return `${item.id}::${item.cor || ''}::${item.tamanho || ''}`;}
  function escapeHtml(value){
    return String(value ?? '').replace(/[&<>"']/g, ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  }
  function carregarCarrinho(){
    try{
      const raw = JSON.parse(localStorage.getItem(CART_KEY) || 'null');
      if(!raw)return [];
      if(Array.isArray(raw))return raw;
      if(raw.savedAt && Date.now() - raw.savedAt > CART_TTL){
        localStorage.removeItem(CART_KEY);
        return [];
      }
      return Array.isArray(raw.items) ? raw.items : [];
    }catch(_){
      localStorage.removeItem(CART_KEY);
      return [];
    }
  }
  function normalizarCarrinho(){
    const map = new Map();
    carrinho.forEach(item=>{
      if(!item || item.id == null)return;
      const qty = Math.max(1, parseInt(item.qty,10) || 1);
      const normalized = {...item,id:String(item.id),qty};
      const key = cartKey(normalized);
      if(map.has(key))map.get(key).qty += qty;
      else map.set(key, normalized);
    });
    carrinho = Array.from(map.values());
  }
  function svCarrinho(){
    normalizarCarrinho();
    localStorage.setItem(CART_KEY, JSON.stringify({savedAt:Date.now(), items:carrinho}));
  }
  function updWpp(){
    const btn = byId('btnWppTopo');
    if(btn)btn.href = `https://wa.me/${S.getWpp()}?text=${encodeURIComponent('Ola! Vim pelo catalogo da Divina Moda.')}`;
  }

  function buildTabs(){
    const prods = produtos();
    const cats = S.getCats();
    const used = ['Todos', ...cats.filter(c=>c!=='Todos')];
    byId('tabs').innerHTML = used.map(c=>{
      const n = c==='Todos' ? prods.length : prods.filter(p=>p.cat===c).length;
      const active = catF===c ? ' on' : '';
      const arrow = c !== 'Todos' ? '<span class="tab-arrow">v</span>' : '';
      return `<button class="tab${active}" data-cat="${escapeHtml(c)}">${escapeHtml(S.ICOS[c] || '')} ${escapeHtml(c)}${arrow}<span class="tab-count">${n}</span></button>`;
    }).join('');
    byId('tabs').querySelectorAll('.tab').forEach(btn=>{
      btn.addEventListener('click',()=>setcat(btn.dataset.cat));
    });
    buildBrandPanel();
  }

  function buildBrandPanel(){
    const panel = byId('brandPanel');
    if(!panel)return;
    if(catF === 'Todos'){
      panel.classList.remove('on');
      panel.innerHTML = '';
      return;
    }
    const prods = produtos().filter(p=>p.cat===catF);
    const brands = [...new Set(prods.map(p=>p.marca || p.subcategoria).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
    const allActive = brandF === 'Todas' ? ' on' : '';
    panel.classList.add('on');
    panel.classList.toggle('collapsed', !brandPanelOpen);
    const chips = `<button class="brand-chip${allActive}" data-brand="Todas">Todas<span>${prods.length}</span></button>` +
      brands.map(brand=>{
        const count = prods.filter(p=>(p.marca || p.subcategoria)===brand).length;
        const active = brandF === brand ? ' on' : '';
        return `<button class="brand-chip${active}" data-brand="${escapeHtml(brand)}">${escapeHtml(brand)}<span>${count}</span></button>`;
      }).join('');
    panel.innerHTML = `<button class="brand-toggle" type="button" onclick="toggleBrandPanel()"><span>${escapeHtml(catF)} por marca/subcategoria</span><span class="brand-caret">v</span></button><div class="brand-chips">${chips}</div>`;
    panel.querySelectorAll('.brand-chip').forEach(btn=>btn.addEventListener('click',()=>setbrand(btn.dataset.brand)));
  }

  function filteredProducts(q=''){
    const query = q.trim().toLowerCase();
    return produtos().filter(p=>{
      if(catF !== 'Todos' && p.cat !== catF)return false;
      if(catF !== 'Todos' && brandF !== 'Todas' && (p.marca || p.subcategoria) !== brandF)return false;
      if(!query)return true;
      return [p.nome,p.desc,p.cat,p.marca,p.subcategoria].some(v=>String(v||'').toLowerCase().includes(query));
    });
  }

  function renderGrid(q=''){
    const g = byId('grid');
    const list = filteredProducts(q);
    byId('catCnt').textContent = `${list.length} produto${list.length!==1?'s':''}`;
    if(!list.length){
      g.innerHTML = '<div class="empty-state"><span class="ei">?</span><p>Nenhum produto encontrado</p></div>';
      return;
    }
    g.innerHTML = list.map(p=>{
      const did = S.domId(p.id);
      const imgH = p.foto ? `<img src="${escapeHtml(p.foto)}" alt="${escapeHtml(p.nome)}" onerror="this.style.display='none'">` : `<div class="card-empty-thumb"><div class="eico">${escapeHtml(S.ICOS[p.cat]||'')}</div><div class="elbl">${escapeHtml(p.cat)}</div></div>`;
      const pr = p.preco ? `<div class="price-main"><span>R$</span>${escapeHtml(p.preco)}</div>` : '<div class="price-consult">Consulte o preco</div>';
      const meta = [
        p.marca ? `Marca: ${p.marca}` : '',
        p.tamanhos?.length ? `Tamanhos: ${p.tamanhos.slice(0,6).join(', ')}${p.tamanhos.length>6?'...':''}` : '',
        p.cores?.length ? `${p.cores.length} cor/modelo` : ''
      ].filter(Boolean).join(' | ');
      return `<div class="card" data-id="${escapeHtml(p.id)}">
        <div class="card-thumb">${imgH}<span class="tag-e tag-tr">${escapeHtml(p.marca || p.cat)}</span><div class="card-shine"></div></div>
        <div class="card-body">
          <div class="card-cat-tag">${escapeHtml(p.cat)}${p.marca ? ` / ${escapeHtml(p.marca)}` : ''}</div>
          <div class="card-name">${escapeHtml(p.nome)}</div>
          ${meta ? `<div class="card-options">${escapeHtml(meta)}</div>` : ''}
          ${p.desc?`<div class="card-desc">${escapeHtml(p.desc.substring(0,100))}${p.desc.length>100?'...':''}</div>`:''}
          <div class="card-price-row">${pr}</div>
        </div>
        <div class="card-foot">
          <a class="btn-zap" href="${S.wppLink(p)}" target="_blank">Pedir</a>
          <button class="btn-cart" id="cart-btn-${did}" data-action="carrinho" data-id="${escapeHtml(p.id)}" title="Adicionar ao carrinho">Carrinho</button>
          <button class="btn-info" data-action="modal" data-id="${escapeHtml(p.id)}">Ver</button>
        </div>
      </div>`;
    }).join('');
    g.querySelectorAll('[data-action="carrinho"]').forEach(btn=>{
      btn.addEventListener('click',()=>addAoCarrinho(btn.dataset.id));
    });
    g.querySelectorAll('[data-action="modal"]').forEach(btn=>{
      btn.addEventListener('click',()=>abrirModal(btn.dataset.id));
    });
  }

  function atualizarCarrinhoComProdutos(){
    let mudou=false;
    carrinho.forEach(item=>{
      const p=produtos().find(x=>String(x.id)===String(item.id));
      if(!p)return;
      ['nome','cat','marca','preco'].forEach(k=>{if(item[k]!==p[k]){item[k]=p[k];mudou=true;}});
      if(!item.foto && p.foto){item.foto=p.foto;mudou=true;}
    });
    if(mudou)svCarrinho();
    atualizarCarrinhoUI();
  }

  function renderTudo(){
    buildTabs();
    renderGrid(byId('sIn')?.value || '');
    atualizarCarrinhoComProdutos();
    const modal = byId('modalOv');
    const mid = modal?.dataset.produtoId;
    if(mid && modal.classList.contains('on')){
      if(produtos().some(p=>String(p.id)===String(mid)))abrirModal(mid);
      else fecharModal();
    }
  }

  function addAoCarrinho(id, opts=null, force=false){
    const p = produtos().find(x=>String(x.id)===String(id));
    if(!p)return;
    if(hasOptions(p) && !force){
      abrirModal(id);
      S.toast('Escolha cor/modelo e tamanho.');
      return;
    }
    const chosen = opts || {};
    const variation = chosen.variation || null;
    const item = {
      id:p.id,nome:p.nome,cat:p.cat,marca:p.marca,preco:p.preco,
      foto:variation?.photo || p.foto,cor:chosen.cor || '',tamanho:chosen.tamanho || '',qty:1
    };
    const key = cartKey(item);
    const exist = carrinho.find(x=>cartKey(x)===key);
    if(exist)exist.qty++;
    else carrinho.push(item);
    svCarrinho();
    atualizarCarrinhoUI();
    const btn = byId('cart-btn-'+S.domId(id));
    if(btn){btn.classList.add('added');setTimeout(()=>btn.classList.remove('added'),350);}
    S.toast('Adicionado ao carrinho.');
  }

  function findVariation(p, color){
    if(!color)return null;
    return (p.variacoes || []).find(v=>(v.label || v.color) === color) || null;
  }
  function getModalSelection(){
    const p = produtos().find(x=>String(x.id)===String(modalProdId));
    const color = byId('mColor')?.value || '';
    const size = byId('mSize')?.value || '';
    return {cor:color,tamanho:size,variation:p ? findVariation(p,color) : null};
  }
  function refreshModalLinks(){
    const p = produtos().find(x=>String(x.id)===String(modalProdId));
    if(!p)return;
    const opts = getModalSelection();
    const variation = opts.variation;
    if(variation?.photo){
      const mi = byId('mImg');
      mi.src = variation.photo;
      mi.style.display = 'block';
    }
    byId('mZap').href = S.wppLink(p, opts);
  }
  function renderModalOptions(p){
    const box = byId('mOptions');
    if(!box)return;
    const colorOptions = p.cores || [];
    const sizeOptions = p.tamanhos || [];
    if(!colorOptions.length && !sizeOptions.length){
      box.innerHTML = '';
      return;
    }
    box.innerHTML = `
      ${colorOptions.length ? `<label>Cor/modelo<select id="mColor" class="modal-select">${colorOptions.map(c=>`<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')}</select></label>` : ''}
      ${sizeOptions.length ? `<label>Tamanho<select id="mSize" class="modal-select">${sizeOptions.map(t=>`<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('')}</select></label>` : ''}
    `;
    byId('mColor')?.addEventListener('change',refreshModalLinks);
    byId('mSize')?.addEventListener('change',refreshModalLinks);
  }

  function abrirModal(id){
    const p = produtos().find(x=>String(x.id)===String(id));
    if(!p)return;
    modalProdId = String(id);
    byId('modalOv').dataset.produtoId = modalProdId;
    byId('mNome').textContent = p.nome;
    byId('mCat').textContent = [p.cat,p.marca].filter(Boolean).join(' / ');
    const mi = byId('mImg');
    if(p.foto){mi.src=p.foto;mi.style.display='block';}else mi.style.display='none';
    const badge = byId('mEBadge');
    if(badge)badge.innerHTML = '';
    byId('mDesc').textContent = p.desc || '';
    renderModalOptions(p);
    byId('mPreco').textContent = p.preco || '--';
    byId('mParc').textContent = p.preco ? '' : 'Consulte o preco via WhatsApp';
    refreshModalLinks();
    const inCart = carrinho.find(x=>String(x.id)===String(id));
    byId('mCartBtn').textContent = inCart ? `No carrinho (${inCart.qty})` : 'Adicionar ao Carrinho';
    byId('modalOv').classList.add('on');
  }

  function fecharModal(){
    byId('modalOv').classList.remove('on');
    delete byId('modalOv').dataset.produtoId;
  }

  function addAoCarrinhoModal(){
    if(!modalProdId)return;
    addAoCarrinho(modalProdId, getModalSelection(), true);
    const inCart = carrinho.find(x=>String(x.id)===String(modalProdId));
    if(inCart)byId('mCartBtn').textContent = `No carrinho (${inCart.qty})`;
  }

  function criarCartItem(item){
    const row = document.createElement('div');
    row.className = 'cart-item';
    row.dataset.key = cartKey(item);
    let thumb;
    if(item.foto){
      thumb = document.createElement('img');
      thumb.className = 'cart-item-img';
      thumb.src = item.foto;
      thumb.alt = item.nome || 'Produto';
      thumb.onerror = ()=>{
        const fallback = document.createElement('div');
        fallback.className = 'cart-item-img';
        fallback.textContent = 'Foto';
        thumb.replaceWith(fallback);
      };
    }else{
      thumb = document.createElement('div');
      thumb.className = 'cart-item-img';
      thumb.textContent = 'Foto';
    }
    const body = document.createElement('div');
    body.className = 'cart-item-body';
    const cat = document.createElement('div');
    cat.className = 'cart-item-cat';
    cat.textContent = [item.cat,item.marca].filter(Boolean).join(' / ') || 'Produto';
    const name = document.createElement('div');
    name.className = 'cart-item-name';
    name.textContent = item.nome || 'Produto';
    const opts = document.createElement('div');
    opts.className = 'cart-item-options';
    opts.textContent = [item.cor ? `Cor/modelo: ${item.cor}` : '', item.tamanho ? `Tam: ${item.tamanho}` : ''].filter(Boolean).join(' | ');
    const price = document.createElement('div');
    price.className = item.preco ? 'cart-item-price' : 'cart-item-no-price';
    price.textContent = item.preco ? `R$ ${item.preco}` : 'Preco a consultar';
    const qty = document.createElement('div');
    qty.className = 'cart-item-qty';
    const minus = document.createElement('button');
    minus.className = 'qty-btn'; minus.type = 'button'; minus.dataset.action = 'qty'; minus.dataset.key = cartKey(item); minus.dataset.delta = '-1'; minus.textContent = '-';
    const val = document.createElement('span');
    val.className = 'qty-val'; val.textContent = item.qty;
    const plus = document.createElement('button');
    plus.className = 'qty-btn'; plus.type = 'button'; plus.dataset.action = 'qty'; plus.dataset.key = cartKey(item); plus.dataset.delta = '1'; plus.textContent = '+';
    qty.append(minus,val,plus);
    body.append(cat,name);
    if(opts.textContent)body.append(opts);
    body.append(price,qty);
    const del = document.createElement('button');
    del.className = 'cart-item-del'; del.type = 'button'; del.dataset.action = 'del'; del.dataset.key = cartKey(item); del.title = 'Remover'; del.textContent = 'x';
    row.append(thumb,body,del);
    return row;
  }

  function onCartItemsClick(e){
    const btn = e.target.closest('[data-action]');
    const items = byId('cartItems');
    if(!btn || !items.contains(btn))return;
    if(btn.dataset.action === 'qty')alterarQty(btn.dataset.key, parseInt(btn.dataset.delta,10));
    if(btn.dataset.action === 'del')removerDoCarrinho(btn.dataset.key);
  }
  function criarCartEmpty(){
    const empty = document.createElement('div');
    empty.className = 'cart-empty';
    empty.id = 'cartEmpty';
    empty.innerHTML = '<div class="cart-empty-ico">+</div><div class="cart-empty-txt">Carrinho vazio</div><div style="font-size:0.75rem;color:var(--muted);text-align:center">Adicione produtos clicando em Carrinho nos cards</div>';
    return empty;
  }
  function parsePreco(preco){
    if(!preco)return null;
    const n = parseFloat(String(preco).replace(/\./g,'').replace(',','.').replace(/[^0-9.]/g,''));
    return Number.isFinite(n) ? n : null;
  }
  function atualizarCarrinhoUI(){
    normalizarCarrinho();
    const totalQty = carrinho.reduce((s,x)=>s+x.qty,0);
    byId('cartBadge').textContent = totalQty;
    byId('cartBadge').classList.toggle('vis',totalQty>0);
    byId('cartSubtitle').textContent = totalQty>0?`${totalQty} item${totalQty>1?'s':''} no carrinho`:'Nenhum item ainda';
    const items = byId('cartItems'), foot = byId('cartFoot');
    if(!items.dataset.cartBound){items.addEventListener('click',onCartItemsClick);items.dataset.cartBound='1';}
    if(!carrinho.length){
      foot.style.display='none';
      items.innerHTML='';
      items.appendChild(criarCartEmpty());
      return;
    }
    foot.style.display='block';
    items.innerHTML = '';
    carrinho.forEach(item=>items.appendChild(criarCartItem(item)));
    let total=0, temPreco=false, semPreco=0;
    carrinho.forEach(item=>{
      const n = parsePreco(item.preco);
      if(n != null){total+=n*item.qty;temPreco=true;} else semPreco++;
    });
    if(temPreco){
      const fmt=total.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
      byId('cartTotalDisplay').innerHTML=`<span class="cart-total-val">R$ ${fmt}</span>`+(semPreco>0?`<span class="cart-total-consult" style="display:block;font-size:0.7rem;margin-top:2px">+ ${semPreco} item${semPreco>1?'s':''} a consultar</span>`:'');
    }else byId('cartTotalDisplay').innerHTML='<span class="cart-total-consult">Consulte precos via WhatsApp</span>';
    let msg='*Pedido - Divina Moda*\\n\\n';
    carrinho.forEach((item,i)=>{
      msg+=`${i+1}. *${item.nome}*\\n`;
      if(item.marca)msg+=`   Marca: ${item.marca}\\n`;
      if(item.cat)msg+=`   Categoria: ${item.cat}\\n`;
      if(item.cor)msg+=`   Cor/modelo: ${item.cor}\\n`;
      if(item.tamanho)msg+=`   Tamanho: ${item.tamanho}\\n`;
      if(item.preco)msg+=`   Preco: R$ ${item.preco}\\n`;
      msg+=`   Quantidade: ${item.qty}\\n\\n`;
    });
    if(temPreco)msg+=`*Total estimado: R$ ${total.toLocaleString('pt-BR',{minimumFractionDigits:2})}*\\n`;
    msg+='\\nPode confirmar disponibilidade?';
    byId('cartWppBtn').href=`https://wa.me/${S.getWpp()}?text=${encodeURIComponent(msg)}`;
  }

  function alterarQty(key,delta){
    const item=carrinho.find(x=>cartKey(x)===key);
    if(!item)return;
    item.qty+=delta;
    if(item.qty<=0)carrinho=carrinho.filter(x=>cartKey(x)!==key);
    svCarrinho();atualizarCarrinhoUI();
  }
  function removerDoCarrinho(key){
    carrinho=carrinho.filter(x=>cartKey(x)!==key);
    svCarrinho();atualizarCarrinhoUI();S.toast('Removido do carrinho.');
  }
  function limparCarrinho(){
    if(!confirm('Limpar todos os itens do carrinho?'))return;
    carrinho=[];svCarrinho();atualizarCarrinhoUI();S.toast('Carrinho limpo.');
  }
  function toggleCarrinho(){byId('cartDrawer').classList.contains('on')?fecharCarrinho():abrirCarrinho();}
  function abrirCarrinho(){byId('cartDrawer').classList.add('on');byId('cartBackdrop').classList.add('on');}
  function fecharCarrinho(){byId('cartDrawer').classList.remove('on');byId('cartBackdrop').classList.remove('on');}
  function setcat(c){
    catF=c;
    brandF='Todas';
    brandPanelOpen = catF !== 'Todos';
    byId('sIn').value='';
    byId('sClear').classList.remove('vis');
    byId('catTit').textContent = catF==='Todos' ? 'Todos os Produtos' : catF;
    buildTabs();renderGrid();
  }
  function setbrand(brand){
    brandF = brand || 'Todas';
    byId('catTit').textContent = brandF==='Todas' ? catF : `${catF} / ${brandF}`;
    buildBrandPanel();renderGrid(byId('sIn')?.value || '');
  }
  function toggleBrandPanel(){
    if(catF === 'Todos')return;
    brandPanelOpen = !brandPanelOpen;
    buildBrandPanel();
  }
  function onSearch(){const q=byId('sIn').value;byId('sClear').classList.toggle('vis',q.length>0);renderGrid(q);}
  function clearSearch(){byId('sIn').value='';byId('sClear').classList.remove('vis');renderGrid();}

  Object.assign(window,{setcat,setbrand,toggleBrandPanel,onSearch,clearSearch,abrirModal,fecharModal,addAoCarrinho,addAoCarrinhoModal,toggleCarrinho,abrirCarrinho,fecharCarrinho,alterarQty,removerDoCarrinho,limparCarrinho});
  byId('modalOv').addEventListener('click',e=>{if(e.target.id==='modalOv')fecharModal();});
  updWpp();atualizarCarrinhoUI();
  S.onChange(renderTudo);
  S.loadProducts().catch(()=>S.toast('Nao foi possivel carregar o Supabase.'));
  S.subscribeRealtime();
})();
