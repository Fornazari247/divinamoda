(function(){
  const S = window.DivinoStore;
  const cfg = window.DIVINO_CONFIG;
  let admCatF = 'Todos';
  let produtoParaExcluir = null;

  function byId(id){return document.getElementById(id);}
  function produtos(){return S.getProducts();}
  function abrirLogin(){byId('loginOv').classList.add('on');byId('lu').value='';byId('lp').value='';byId('lerr').style.display='none';}
  function fecharLogin(){byId('loginOv').classList.remove('on');}
  function login(){
    const u=byId('lu').value,p=byId('lp').value;
    if(u===cfg.adminUser&&p===cfg.adminPassword){sessionStorage.setItem('ds4_admin','ok');fecharLogin();abrirAdm();}
    else byId('lerr').style.display='block';
  }
  function abrirAdm(){byId('admPnl').classList.add('on');byId('wppIn').value=S.getWpp();renderCats();buildAdmTabs();renderAdmGrid();}
  function sairAdm(){sessionStorage.removeItem('ds4_admin');byId('admPnl').classList.remove('on');abrirLogin();}
  function salvarWpp(){S.setWpp(byId('wppIn').value);S.toast('✅ WhatsApp salvo!');}

  function renderCats(){
    const cats = S.getCats();
    const wrap = byId('catsWrap');
    wrap.innerHTML = cats.map(c=>`<div class="ctag" data-cat="${c.replace(/"/g,'&quot;')}">${S.ICOS[c]||'📦'} ${c}<button class="ctagdel" data-action="delcat" data-cat="${c.replace(/"/g,'&quot;')}">✕</button></div>`).join('');
    wrap.querySelectorAll('[data-action="delcat"]').forEach(btn=>{
      btn.addEventListener('click',()=>delCat(btn.dataset.cat));
    });
    const s=byId('nCat');
    if(s)s.innerHTML = cats.map(c=>`<option value="${c}">${c}</option>`).join('');
  }

  function addCat(){
    const v=byId('ncIn').value.trim();
    if(!v)return;
    S.addCat(v);byId('ncIn').value='';renderCats();buildAdmTabs();S.toast('✅ Categoria adicionada!');
  }
  function delCat(c){
    if(!confirm(`Excluir a aba "${c}"? Os produtos existentes continuam nessa categoria.`))return;
    S.removeCat(c);renderCats();buildAdmTabs();renderAdmGrid();S.toast('🗑 Aba excluída');
  }

  function buildAdmTabs(){
    const tabsEl = byId('admTabs');
    tabsEl.innerHTML = ['Todos',...S.getCats()].map(c=>`<button class="atab${admCatF===c?' on':''}" data-cat="${c.replace(/"/g,'&quot;')}">${c}</button>`).join('');
    tabsEl.querySelectorAll('.atab').forEach(btn=>{
      btn.addEventListener('click',()=>admMuda(btn.dataset.cat));
    });
  }

  function admMuda(c){admCatF=c;buildAdmTabs();renderAdmGrid();}

  function renderAdmGrid(){
    const g=byId('admGrid');
    const list = admCatF==='Todos'?produtos():produtos().filter(p=>p.cat===admCatF);
    if(!list.length){g.innerHTML=`<div class="empty-state" style="grid-column:1/-1"><span class="ei">📦</span><p>Sem produtos aqui</p></div>`;return;}
    g.innerHTML = list.map(p=>{
      const did=S.domId(p.id);
      return `<div class="ac" data-id="${p.id}"><div class="ac-img">${p.foto?`<img src="${p.foto}">`:`<span class="ac-ico">${S.ICOS[p.cat]||'Produto'}</span>`}</div><div class="ac-body"><div class="ac-cat">${p.cat}${p.marca?' / '+p.marca:''}</div><div class="ac-name">${p.nome}</div><label class="adm-foto-lbl">Trocar Foto<input type="file" accept="image/*" data-action="trocafoto" data-id="${p.id}"></label><input class="ai" type="text" value="${p.nome||''}" placeholder="Nome" id="nm-${did}"><select class="asel" id="ct-${did}">${S.getCats().map(c=>`<option value="${c}"${p.cat===c?' selected':''}>${c}</option>`).join('')}</select><input class="ai" type="text" value="${p.preco||''}" placeholder="Seu preco (ex: 49,90)" id="pc-${did}"><select class="asel" id="en-${did}"><option value="espera" selected>Consultar disponibilidade</option></select><input class="ai" type="text" value="${p.prazo||''}" placeholder="Prazo / observacao" id="pr-${did}"><textarea class="ai" placeholder="Descricao" id="de-${did}" style="min-height:52px;resize:vertical">${p.desc||''}</textarea><div class="ac-acts"><button class="btn-sv" data-action="salvar" data-id="${p.id}">Salvar</button><button class="btn-rm" data-action="excluir" data-id="${p.id}">Excluir</button></div></div></div>`;
    }).join('');
    // Event listeners no grid
    g.querySelectorAll('[data-action="trocafoto"]').forEach(inp=>{
      inp.addEventListener('change',()=>trocaFoto(inp.dataset.id, inp));
    });
    g.querySelectorAll('[data-action="salvar"]').forEach(btn=>{
      btn.addEventListener('click',()=>salvProd(btn.dataset.id));
    });
    g.querySelectorAll('[data-action="excluir"]').forEach(btn=>{
      btn.addEventListener('click',()=>delProd(btn.dataset.id));
    });
  }

  async function trocaFoto(id,inp){
    const file=inp.files&&inp.files[0];if(!file)return;
    const p=produtos().find(x=>String(x.id)===String(id));if(!p)return;
    try{await S.updateProduct(p,file);S.toast('✅ Foto atualizada!');}
    catch(err){console.error(err);S.toast('⚠ Erro ao enviar foto. Verifique Storage/RLS.');}
    finally{inp.value='';}
  }

  async function salvProd(id){
    const p=produtos().find(x=>String(x.id)===String(id));if(!p)return;
    const did=S.domId(id);
    const upd={...p,nome:byId(`nm-${did}`).value.trim()||p.nome,cat:byId(`ct-${did}`).value,preco:byId(`pc-${did}`).value.trim(),entrega:byId(`en-${did}`).value,prazo:byId(`pr-${did}`).value.trim(),desc:byId(`de-${did}`).value.trim()};
    try{await S.updateProduct(upd);S.toast('✅ Salvo!');}
    catch(err){console.error(err);S.toast('⚠ Erro ao salvar. Verifique permissões do Supabase.');}
  }

  function abrirConfirmExcluir(id){
    const p=produtos().find(x=>String(x.id)===String(id));
    if(!p)return;
    produtoParaExcluir=String(id);
    let ov=byId('deleteOv');
    if(!ov){
      ov=document.createElement('div');
      ov.id='deleteOv';
      ov.className='add-overlay';
      ov.innerHTML=`<div class="add-modal" style="max-width:430px"><div class="add-modal-top"><h3>Excluir Produto</h3><button class="xbtn" id="btnFecharDelete">✕</button></div><div class="add-modal-body"><p id="deleteMsg" style="font-size:.9rem;color:var(--muted);line-height:1.6;margin-bottom:18px"></p><div class="ac-acts"><button class="btn-rm" style="flex:1" id="btnConfirmarDelete">🗑 Excluir</button><button class="btn-sv" style="flex:1" id="btnCancelarDelete">Cancelar</button></div></div></div>`;
      document.body.appendChild(ov);
      ov.addEventListener('click',e=>{if(e.target.id==='deleteOv')fecharConfirmExcluir();});
      byId('btnFecharDelete').addEventListener('click',fecharConfirmExcluir);
      byId('btnCancelarDelete').addEventListener('click',fecharConfirmExcluir);
      byId('btnConfirmarDelete').addEventListener('click',confirmarExcluirProduto);
    }
    byId('deleteMsg').innerHTML=`Tem certeza que deseja excluir <strong style="color:#fff">${p.nome}</strong>?<br>Esta alteração aparece no site em tempo real.`;
    ov.classList.add('on');
  }

  function fecharConfirmExcluir(){
    produtoParaExcluir=null;
    const ov=byId('deleteOv');
    if(ov)ov.classList.remove('on');
  }

  async function confirmarExcluirProduto(){
    if(!produtoParaExcluir)return;
    const id=produtoParaExcluir;
    try{
      fecharConfirmExcluir();
      await S.deleteProduct(id);
      S.toast('🗑 Produto removido');
    }
    catch(err){console.error(err);S.toast('⚠ Erro ao excluir. Verifique permissões do Supabase.');}
  }

  function delProd(id){abrirConfirmExcluir(id);}

  function abrirAdd(){renderCats();byId('linkIn').value='';setIS('','');byId('addOv').classList.add('on');}
  function fecharAdd(){byId('addOv').classList.remove('on');}
  function setIS(t,m){const el=byId('importStatus');el.textContent=m;el.className='import-status'+(t?' '+t:'');}
  function prevFoto(inp){
    const pv=byId('fPrev');
    if(inp.files[0]){const r=new FileReader();r.onload=e=>{pv.src=e.target.result;pv.style.display='block';};r.readAsDataURL(inp.files[0]);}
  }

  async function addProd(){
    const nome=byId('nNome').value.trim();
    if(!nome){alert('Digite o nome');return;}
    const btn=document.querySelector('#addOv .fp');
    const old=btn.textContent;
    btn.disabled=true;btn.textContent='⏳ Salvando...';
    try{
      await S.createProduct({
        nome,
        cat:byId('nCat').value,
        desc:byId('nDesc').value.trim(),
        entrega:byId('nEnt').value,
        prazo:byId('nPrazo').value.trim(),
        preco:byId('nPreco').value.trim(),
        foto:''
      }, byId('nFoto').files[0]);
      fecharAdd();S.toast('✅ Produto cadastrado!');
      ['nNome','nDesc','nPrazo','nPreco','linkIn'].forEach(i=>byId(i).value='');
      byId('nFoto').value='';byId('fPrev').style.display='none';setIS('','');
    }catch(err){
      console.error(err);
      S.toast('⚠ Erro ao cadastrar. Verifique tabela, policies e Storage.');
    }finally{
      btn.disabled=false;btn.textContent=old;
    }
  }

  function importarLink(){
    const url=byId('linkIn').value.trim();
    if(!url||!url.startsWith('http')){setIS('err','⚠ Cole um link válido ou preencha manualmente.');return;}
    const slug=url.split('/').filter(Boolean).pop().replace(/\?.*$/,'').replace(/[-_]/g,' ').replace(/\d{5,}/g,'').trim();
    if(slug){byId('nNome').value=slug.charAt(0).toUpperCase()+slug.slice(1);setIS('err','⚠ Preenchi o nome pela URL. Confira e complete antes de cadastrar.');}
  }

  function parseCSVLine(line,sep){
    const cols=[];
    let cur='',quoted=false;
    for(let i=0;i<line.length;i++){
      const ch=line[i],next=line[i+1];
      if(ch==='"'&&quoted&&next==='"'){cur+='"';i++;continue;}
      if(ch==='"'){quoted=!quoted;continue;}
      if(ch===sep&&!quoted){cols.push(cur.trim());cur='';continue;}
      cur+=ch;
    }
    cols.push(cur.trim());
    return cols;
  }

  function importarCSV(input){
    const file=input.files[0];if(!file)return;
    const st=byId('csvStatus');st.textContent='⏳ Lendo arquivo...';st.style.color='var(--muted)';
    const reader=new FileReader();
    reader.onload=async e=>{
      try{
        const lines=e.target.result.split('\n').map(l=>l.trim()).filter(Boolean);
        if(lines.length<2){st.textContent='❌ Arquivo vazio ou sem dados.';st.style.color='#f87171';return;}
        const sep=lines[0].includes(';')?';':',';
        const headers=parseCSVLine(lines[0],sep).map(h=>h.trim().toLowerCase());
        const idx={nome:headers.findIndex(h=>h.includes('nome')),cat:headers.findIndex(h=>h.includes('categor')),desc:headers.findIndex(h=>h.includes('descri')||h.includes('desc')),preco:headers.findIndex(h=>h.includes('venda')||h.includes('preco')||h.includes('preço')),ent:headers.findIndex(h=>h.includes('entrega')),prazo:headers.findIndex(h=>h.includes('prazo')),foto:headers.findIndex(h=>h.includes('foto')||h.includes('imagem'))};
        if(idx.nome<0){st.textContent='❌ Coluna Nome não encontrada.';st.style.color='#f87171';return;}
        let adicionados=0,ignorados=0;
        for(let i=1;i<lines.length;i++){
          const cols=parseCSVLine(lines[i],sep).map(c=>c.trim().replace(/^"|"$/g,''));
          const nome=cols[idx.nome]||'';if(!nome){ignorados++;continue;}
          if(produtos().some(p=>p.nome.toLowerCase()===nome.toLowerCase())){ignorados++;continue;}
          await S.createProduct({nome,cat:cols[idx.cat]||'Outros',desc:cols[idx.desc]||'',preco:(cols[idx.preco]||'').replace(/R\$\s*/g,'').trim(),entrega:'espera',prazo:cols[idx.prazo]||'',foto:idx.foto>=0?(cols[idx.foto]||''):''});
          adicionados++;
        }
        st.textContent=`✅ ${adicionados} produtos importados!${ignorados?' ('+ignorados+' ignorados)':''}`;
        st.style.color='#34d399';
      }catch(err){console.error(err);st.textContent='❌ Erro ao importar CSV.';st.style.color='#f87171';}
      input.value='';
    };
    reader.readAsText(file,'UTF-8');
  }

  function renderTudo(){renderCats();buildAdmTabs();renderAdmGrid();}

  Object.assign(window,{abrirLogin,fecharLogin,login,abrirAdm,sairAdm,salvarWpp,addCat,delCat,admMuda,trocaFoto,salvProd,delProd,abrirConfirmExcluir,fecharConfirmExcluir,confirmarExcluirProduto,abrirAdd,fecharAdd,prevFoto,addProd,importarLink,importarCSV});
  byId('addOv').addEventListener('click',e=>{if(e.target.id==='addOv')fecharAdd();});
  byId('loginOv').addEventListener('click',e=>{if(e.target.id==='loginOv')fecharLogin();});
  S.onChange(renderTudo);
  S.loadProducts().catch(()=>S.toast('⚠ Não foi possível carregar o Supabase'));
  S.subscribeRealtime();
  if(sessionStorage.getItem('ds4_admin')==='ok')abrirAdm();else abrirLogin();
})();
