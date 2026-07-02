(function(){
  const cfg = window.DIVINO_CONFIG;
  const WDEF = cfg.whatsappDefault;
  const DEFAULT_CATS = ['Tenis','Camisa','Calças','Bermudas','Chinelos','Chuteiras','Tenis Infantil','Meias','Acessorios','Outros'];
  const DEFAULT_PRODUCTS = [
    {id:'1',nome:'Produto exemplo',cat:'Tenis',marca:'Nike',subcategoria:'Nike',desc:'Cadastre seus produtos no painel.',entrega:'espera',prazo:'',preco:'',foto:'',tamanhos:[],cores:[],galeria:[],variacoes:[]}
  ];
  const ICOS = {Todos:'*',Tenis:'Tenis',Camisa:'Camisa','Calças':'Calças',Bermudas:'Bermudas',Chinelos:'Chinelos',Chuteiras:'Chuteiras','Tenis Infantil':'Infantil',Meias:'Meias',Acessorios:'Acessorios',Outros:'Outros'};

  const supabase = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, {
    realtime: { params: { eventsPerSecond: 20 } }
  });

  let products = [];
  let channel = null;
  let listeners = [];
  let wpp = localStorage.getItem('ds4_wpp') || WDEF;
  let extraCats = JSON.parse(localStorage.getItem('ds4_cats') || 'null') || DEFAULT_CATS.slice();

  function novoId(){return `${Date.now()}-${Math.random().toString(36).slice(2,9)}`;}
  function asArray(value){
    if(Array.isArray(value))return value.filter(v=>v != null);
    if(typeof value === 'string' && value.trim()){
      try{
        const parsed = JSON.parse(value);
        if(Array.isArray(parsed))return parsed.filter(v=>v != null);
      }catch(_){}
      return value.split('|').map(v=>v.trim()).filter(Boolean);
    }
    return [];
  }
  function normalize(p={}){
    const cat = p.cat || p.categoria || 'Outros';
    const marca = p.marca || p.brand || '';
    const subcategoria = p.subcategoria || p.subcategory || marca || cat;
    return {
      id:String(p.id ?? novoId()),
      nome:p.nome || '',
      cat,
      marca,
      subcategoria,
      desc:p.desc ?? p.descricao ?? '',
      entrega:p.entrega || 'espera',
      prazo:p.prazo || '',
      preco:p.preco || '',
      foto:p.foto || p.imagem || p.image_url || '',
      tamanhos:asArray(p.tamanhos),
      cores:asArray(p.cores),
      galeria:asArray(p.galeria),
      variacoes:asArray(p.variacoes)
    };
  }
  function toRow(p){
    const n = normalize(p);
    return {
      id:n.id,nome:n.nome,categoria:n.cat,descricao:n.desc,entrega:n.entrega,prazo:n.prazo,preco:n.preco,foto:n.foto,
      marca:n.marca,subcategoria:n.subcategoria,tamanhos:n.tamanhos,cores:n.cores,galeria:n.galeria,variacoes:n.variacoes
    };
  }
  function sameProduct(a,b){return JSON.stringify(normalize(a))===JSON.stringify(normalize(b));}
  function persistFallback(){localStorage.setItem('ds4_prods',JSON.stringify(products));}
  function notify(){persistFallback();listeners.forEach(fn=>fn(getProducts()));}
  function getProducts(){return products.map(p=>({...p, tamanhos:[...p.tamanhos], cores:[...p.cores], galeria:[...p.galeria], variacoes:[...p.variacoes]}));}
  function getCats(){
    const fromProducts = products.map(p=>p.cat).filter(Boolean);
    return [...new Set([...DEFAULT_CATS, ...extraCats, ...fromProducts])];
  }
  function getBrands(cat='Tenis'){
    return [...new Set(products.filter(p=>p.cat===cat).map(p=>p.marca || p.subcategoria).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
  }
  function setWpp(n){
    wpp = String(n || '').replace(/\D/g,'') || WDEF;
    localStorage.setItem('ds4_wpp', wpp);
  }
  function getWpp(){return wpp || WDEF;}
  function addCat(cat){
    const c = String(cat || '').trim();
    if(!c || extraCats.includes(c))return;
    extraCats.push(c);
    localStorage.setItem('ds4_cats',JSON.stringify(extraCats));
    notify();
  }
  function removeCat(cat){
    extraCats = extraCats.filter(c=>c!==cat);
    localStorage.setItem('ds4_cats',JSON.stringify(extraCats));
    notify();
  }
  function upsertLocal(row){
    const p = normalize(row);
    const idx = products.findIndex(x=>String(x.id)===String(p.id));
    if(idx >= 0){
      if(sameProduct(products[idx], p))return;
      products[idx] = p;
    }else{
      products.push(p);
    }
    notify();
  }
  function removeLocal(id){
    const before = products.length;
    products = products.filter(p=>String(p.id)!==String(id));
    if(products.length !== before)notify();
  }
  async function loadProducts(){
    let res = await supabase.from(cfg.table).select('*').order('created_at',{ascending:true});
    if(res.error && res.error.code === '42703')res = await supabase.from(cfg.table).select('*');
    if(res.error){
      console.error('Erro ao carregar Supabase:',res.error);
      const cached = JSON.parse(localStorage.getItem('ds4_prods') || 'null');
      products = (cached && cached.length ? cached : DEFAULT_PRODUCTS).map(normalize);
      notify();
      throw res.error;
    }
    products = (res.data || []).map(normalize);
    if(!products.length)products = DEFAULT_PRODUCTS.map(normalize);
    notify();
  }
  function subscribeRealtime(){
    if(channel)return;
    channel = supabase
      .channel('divino-produtos-realtime')
      .on('postgres_changes',{event:'INSERT',schema:'public',table:cfg.table},payload=>upsertLocal(payload.new))
      .on('postgres_changes',{event:'UPDATE',schema:'public',table:cfg.table},payload=>upsertLocal(payload.new))
      .on('postgres_changes',{event:'DELETE',schema:'public',table:cfg.table},payload=>{
        const id = payload.old?.id || payload.new?.id;
        if(id)removeLocal(id);
        else loadProducts().catch(console.error);
      })
      .subscribe(status=>{
        if(status === 'SUBSCRIBED')loadProducts().catch(console.error);
      });
  }
  function onChange(fn){
    listeners.push(fn);
    return ()=>{listeners = listeners.filter(x=>x!==fn);};
  }
  async function uploadImage(file,id){
    if(!file)return '';
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g,'') || 'jpg';
    const path = `produtos/${String(id).replace(/[^a-zA-Z0-9_-]/g,'_')}-${Date.now()}.${ext}`;
    const {error} = await supabase.storage.from(cfg.bucket).upload(path,file,{cacheControl:'3600',upsert:false,contentType:file.type || 'image/jpeg'});
    if(error)throw error;
    const {data} = supabase.storage.from(cfg.bucket).getPublicUrl(path);
    return data?.publicUrl || '';
  }
  async function createProduct(prod,file){
    const id = prod.id || novoId();
    const row = toRow({...prod,id});
    if(file)row.foto = await uploadImage(file,id);
    const {data,error} = await supabase.from(cfg.table).insert(row).select().single();
    if(error)throw error;
    upsertLocal(data || row);
    return normalize(data || row);
  }
  async function updateProduct(prod,file){
    const row = toRow(prod);
    if(file)row.foto = await uploadImage(file,prod.id);
    const {data,error} = await supabase.from(cfg.table).update(row).eq('id',String(prod.id)).select().single();
    if(error)throw error;
    upsertLocal(data || row);
    return normalize(data || row);
  }
  async function deleteProduct(id){
    const {error} = await supabase.from(cfg.table).delete().eq('id',String(id));
    if(error)throw error;
    removeLocal(id);
  }
  function wppLink(p, opts={}){
    const n = getWpp();
    let m = `Ola! Tenho interesse no produto da Divina Moda:\n\n*${p.nome}*\n`;
    if(p.marca)m += `Marca: ${p.marca}\n`;
    if(p.cat)m += `Categoria: ${p.cat}\n`;
    if(opts.cor)m += `Cor/modelo: ${opts.cor}\n`;
    if(opts.tamanho)m += `Tamanho: ${opts.tamanho}\n`;
    if(p.preco)m += `Preco: R$ ${p.preco}\n`;
    m += '\nPode confirmar disponibilidade?';
    return `https://wa.me/${n}?text=${encodeURIComponent(m)}`;
  }
  function toast(msg){
    const el = document.getElementById('toast');
    if(!el)return;
    el.textContent = msg;
    el.classList.add('on');
    clearTimeout(toast.t);
    toast.t = setTimeout(()=>el.classList.remove('on'),2400);
  }
  function jsArg(v){return JSON.stringify(String(v));}
  function domId(v){return String(v).replace(/[^a-zA-Z0-9_-]/g,'_');}

  window.DivinoStore = {
    ICOS, normalize, getProducts, getCats, getBrands, addCat, removeCat, getWpp, setWpp,
    loadProducts, subscribeRealtime, onChange, createProduct, updateProduct, deleteProduct,
    uploadImage, wppLink, toast, jsArg, domId, supabase
  };
  window.addEventListener('beforeunload',()=>{if(channel)supabase.removeChannel(channel);});
})();
