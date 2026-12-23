'use strict';
const $=(s,p=document)=>p.querySelector(s), app=$('#app'), jan=$('#janela');
const h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const din=c=>c==null?'Sem valor':(c/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}).replace(/\u00a0/g,' ');
const D=s=>new Date(s+'T12:00:00'), iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const mais=(s,n)=>{const d=D(s);d.setDate(d.getDate()+n);return iso(d)}, br=s=>s?s.slice(8,10)+'/'+s.slice(5,7):'', brA=s=>s?br(s)+'/'+s.slice(0,4):'';
const DIAS=['domingo','segunda','terça','quarta','quinta','sexta','sábado'], dia=s=>DIAS[D(s).getDay()];
const cnpjF=c=>c.replace(/(..)(...)(...)(....)(..)/,'$1.$2.$3/$4-$5'), soma=l=>l.reduce((a,b)=>a+(b.valor||0),0);
const lerValor=t=>{t=t.trim().replace(/[R$\s]/g,'');if(!t)return null;if(t.includes(','))t=t.replace(/\./g,'').replace(',','.');else if(/^\d{1,3}(\.\d{3})+$/.test(t))t=t.replace(/\./g,'');if(!/^\d+(\.\d{1,2})?$/.test(t))throw Error('Valor inválido. Exemplo: 1.250,90');return Math.round(+t*100)};
const toque=matchMedia('(pointer:coarse)').matches;
let E={},L=[],hoje='',forn=[],aba='aberto',loja='',busca='',fila=[],rodando=false,som;

async function api(acao,d={}){
  let r,j;try{r=await fetch('api.php?acao='+acao,{method:'POST',headers:{'Content-Type':'application/json','X-Boletos':'1'},body:JSON.stringify(d)});j=await r.json()}
  catch{const e=Error('Sem conexão com o sistema. Não foi salvo.');e.rede=true;throw e}
  if(!r.ok){const e=Error(j.erro||'Deu um erro.');e.st=r.status;e.rep=j.repetido;throw e} return j}
let tr;const recado=t=>{$('#recado').textContent=t;clearTimeout(tr);tr=setTimeout(()=>$('#recado').textContent='',4500)};
const falha=e=>{recado(e.message);if(e.st===401){if(jan.open)jan.close();setTimeout(inicio,900)}};
function bip(t){try{som??=new AudioContext();som.resume();const ns={ok:[[1200,0,.09]],aviso:[[700,0,.12],[900,.16,.12]],erro:[[260,0,.22],[200,.27,.32]]}[t];for(const[f,q,d]of ns){const o=som.createOscillator(),g=som.createGain();o.type=t==='erro'?'square':'sine';o.frequency.value=f;g.gain.value=.16;o.connect(g).connect(som.destination);o.start(som.currentTime+q);o.stop(som.currentTime+q+d)}}catch{}}
const focar=()=>{const c=$('#codigo');if(c&&!jan.open&&!toque)c.focus()};
async function enviar(f,fn){const b=$('[type=submit]',f),er=$('.erro',f);b.disabled=true;if(er)er.textContent='';try{await fn()}catch(e){if(e.st===401&&jan.open)falha(e);else if(er)er.textContent=e.message;else recado(e.message)}finally{b.disabled=false}}

async function inicio(){try{E=await api('inicio')}catch(e){app.innerHTML=`<p class="carregando">${h(e.message)}</p>`;return}
  if(!E.instalado)instalar();else if(!E.papel)entrar();else if(!E.nome)nome();else{casca();await carregar()}}
const cx=t=>{app.innerHTML=`<div class="entrada"><div class="caixa">${t}</div></div>`;$('input,button',app)?.focus()};
function instalar(){cx(`<h1>Primeiro acesso</h1><p>Crie as duas senhas do sistema.</p><form><label>Código de instalação<input name="codigo" autocomplete="off" required></label>
  <label>Senha da equipe <small>só para bipar</small><input name="equipe" type="password" minlength="8" autocomplete="new-password" required></label><label>Senha da gestão <small>acesso completo</small><input name="gestao" type="password" minlength="8" autocomplete="new-password" required></label>
  <label>Nomes da gestão <small>um por linha</small><textarea name="nomes_gestao" rows="2" required></textarea></label><label>Nomes da equipe <small>um por linha</small><textarea name="nomes_equipe" rows="4"></textarea></label><p class="erro"></p><button type="submit" class="btn pri">Criar e continuar</button></form>`);
  $('form').onsubmit=e=>{e.preventDefault();const f=e.target;enviar(f,async()=>{await api('instalar',Object.fromEntries(new FormData(f)));recado('Pronto. Agora entre com sua senha.');inicio()})}}
function entrar(){cx(`<h1>Boletos da Semana</h1><p>Farmácia Bem Estar</p><form><label>Senha<input name="senha" type="password" autocomplete="current-password" required></label><p class="erro"></p><button type="submit" class="btn pri">Entrar</button></form>`);
  $('form').onsubmit=e=>{e.preventDefault();const f=e.target;enviar(f,async()=>{Object.assign(E,await api('entrar',{senha:f.senha.value}));nome()})}}
function nome(){cx(`<h1>Quem é você?</h1><p>Seu nome fica marcado em cada boleto.</p><div class="nomes">${E.nomes.map(n=>`<button class="btn">${h(n)}</button>`).join('')||'<p>Nenhum nome cadastrado. Peça para a gestão cadastrar em Ajustes.</p>'}</div>`);
  app.querySelectorAll('.nomes .btn').forEach((b,i)=>b.onclick=async()=>{try{Object.assign(E,await api('nome',{nome:E.nomes[i]}));casca();await carregar()}catch(e){falha(e)}})}
const lojaDe=b=>E.lojas.find(l=>l.cnpj===b.cnpj)?.nome, L2=b=>b.cnpj_status==='ok'&&b.cnpj!==E.lojas[0].cnpj;
const partes=l=>{const r=E.lojas.map(x=>[x.nome,l.filter(b=>b.cnpj===x.cnpj)]);r.push(['CNPJ a conferir',l.filter(b=>b.cnpj_status==='conferir')]);return r.filter(x=>x[1].length)};
const botoesLoja=()=>E.lojas.map((l,i)=>`<button class="btn ${i?'l2':'ok'}" data-a="cnpjok" data-c="${l.cnpj}">${h(l.nome)}</button>`).join('')+'<button class="btn ruim" data-a="cnpjoutro">Outro CNPJ</button>';
const G=()=>E.papel==='gestao';
function casca(){app.innerHTML=`<header><div class="dentro"><div class="marca"><b>Boletos da Semana</b><span>Farmácia Bem Estar, ${E.lojas.map(l=>h(l.nome)).join(' e ')}</span></div><div class="acoes"><span>${h(E.nome)}</span>${G()?'<button class="btn" data-a="ajustes">Ajustes</button>':''}<button class="btn" data-a="sair">Sair</button></div></div></header>
  <section class="bipe"><div class="dentro"><form id="fb"><label for="codigo">Bipe o boleto</label><div class="campo"><input id="codigo" inputmode="numeric" autocomplete="off" placeholder="Código de barras ou números do boleto"><button class="btn lan">Lançar</button><button type="button" class="btn cam" data-a="camera">Câmera</button></div><div class="laser" id="laser" aria-hidden="true"></div><div class="sob"><p class="dica" id="dica"></p><button type="button" class="lnk" data-a="manual">Lançar sem código</button></div></form><div id="ultimo" aria-live="polite"></div></div></section>
  <main class="dentro"><div id="topo"></div>${G()?`<div class="filtros"><div class="abas" role="group" aria-label="Loja"><button class="btn" data-a="loja" data-v="" aria-pressed="true">Todas</button>${E.lojas.map(l=>`<button class="btn" data-a="loja" data-v="${l.cnpj}" aria-pressed="false">${h(l.nome)}</button>`).join('')}</div><label class="busca"><span class="ler">Buscar</span><input id="busca" type="search" placeholder="Buscar fornecedor ou valor" autocomplete="off"></label></div>`:''}<div id="corpo"></div></main>`;loja=busca='';
  if($('#busca')){$('#busca').oninput=e=>{busca=e.target.value;if(busca.replace(/\D/g,'').length<44)desenha()};$('#busca').onkeydown=e=>{if(e.key==='Enter'&&e.target.value.replace(/\D/g,'').length>=44){fila.push(e.target.value);e.target.value=busca='';roda()}}}
  const c=$('#codigo');let t0=0,tm;
  const dica=()=>{const f=document.activeElement===c;$('#dica').textContent=f||toque?'Pode bipar um atrás do outro.':'Clique no campo acima para voltar a bipar.';$('#dica').classList.toggle('parado',!f&&!toque)};
  c.onfocus=c.onblur=()=>setTimeout(dica);c.oninput=()=>{clearTimeout(tm);const n=c.value.replace(/\D/g,'').length;if(n<=1)t0=performance.now();if(n===44&&performance.now()-t0<1500)tm=setTimeout(lanca,250)};
  const lanca=()=>{clearTimeout(tm);const v=c.value.trim();c.value='';if(v){fila.push(v);roda()}};
  $('#fb').onsubmit=e=>{e.preventDefault();lanca()};dica();focar()}
async function roda(){if(rodando)return;rodando=true;while(fila.length){const cod=fila.shift();try{const{boleto:b}=await api('bipar',{codigo:cod});L.push(b);const falta=!b.vencimento||!b.valor;bip(falta||(b.pagar_ate&&b.pagar_ate<=hoje)?'aviso':'ok');luz();ultimo(b);desenha()}
  catch(e){bip('erro');ultimo(null,e.message,e.rede?cod:null);if(e.st===401){falha(e);fila=[]}}}rodando=false;focar()}
const luz=()=>{const l=$('#laser');if(l){l.classList.remove('leu');void l.offsetWidth;l.classList.add('leu')}};
const seloCnpj=b=>b.cnpj_status==='outro'?`<span class="av r1">OUTRO CNPJ: ${cnpjF(b.cnpj)}</span>`:L2(b)?`<span class="selo2">${h(lojaDe(b)).toUpperCase()}</span>`:b.cnpj_status==='ok'?`<span class="av g">${h(lojaDe(b))}</span>`:'<span class="av">Conferir CNPJ do pagador</span>';
function ultimo(b,erro,cod){const u=$('#ultimo');if(!u)return;if(erro){u.className='u-erro';u.innerHTML=`<div><strong>${h(erro)}</strong></div>${cod?'<button class="btn">Tentar de novo</button>':''}`;if(cod)$('button',u).onclick=()=>{fila.push(cod);roda()};return}
  const s=!b.vencimento?'Falta o vencimento':b.pagar_ate<hoje?'VENCIDO em '+br(b.vencimento):b.vencimento===hoje?'VENCE HOJE':`Vence ${dia(b.vencimento)}, ${br(b.vencimento)}`;
  u.dataset.id=b.id;u.className=!b.vencimento||!b.valor||b.pagar_ate<=hoje?'u-aviso':b.cnpj_status==='outro'?'u-erro':'u-ok';
  u.innerHTML=`<div><strong>${h(s)}, ${din(b.valor)}</strong>${b.fornecedor?h(b.fornecedor)+(b.sugerido?' (nome sugerido, confira)':'')+', ':''}${h(b.banco)}. ${seloCnpj(b)}</div><div class="acoes" data-id="${b.id}">${b.cnpj_status==='conferir'?botoesLoja():''}<button class="btn" data-a="editar">Completar dados</button></div>`}
async function carregar(){try{const r=await api('lista');L=r.boletos;hoje=r.hoje;forn=r.fornecedores;desenha();const u=$('#ultimo');if(u?.dataset.id&&u.innerHTML&&!u.classList.contains('u-erro')){const b=L.find(x=>x.id==u.dataset.id);b?ultimo(b):u.innerHTML=''}}catch(e){falha(e)}}
const fimSem=()=>mais(hoje,(7-D(hoje).getDay())%7);
function grupos(l=L.filter(b=>!b.pago_em)){const am=mais(hoje,1),f=fimSem(),f2=mais(f,7),g={o:[],x:[],v:[],h:[],a:[],s:[],p:[],d:[]};
  for(const b of l)(b.cnpj_status==='outro'?g.o:!b.vencimento||!b.valor?g.x:b.pagar_ate<hoje?g.v:b.vencimento<=hoje?g.h:b.vencimento===am?g.a:b.vencimento<=f?g.s:b.vencimento<=f2?g.p:g.d).push(b);
  for(const k in g)g[k].sort((a,b)=>(a.vencimento||'').localeCompare(b.vencimento||'')||a.id-b.id);return g}
function linha(b){const n=b.fornecedor||'Fornecedor não informado',pg=b.pago_em;
  return `<div class="b" data-id="${b.id}"><div class="d">${b.vencimento?`<b>${br(b.vencimento)}</b><span>${dia(b.vencimento)}</span>`:'<b>Sem data</b>'}</div><div>${L2(b)?seloCnpj(b):''}<div class="n ${b.fornecedor?'':'falta'}">${h(n)}${b.parcela?`, parcela ${h(b.parcela)}`:''}</div><div class="s">${h(b.banco)}, lançado por ${h(b.por)}${b.sugerido?'. Nome sugerido, confira':''}${b.obs?'. '+h(b.obs):''}</div>${pg?`<div class="av g">Pago em ${br(pg)} por ${h(b.pago_por)}</div>`:(b.aviso?`<div class="av">${h(b.aviso)}</div>`:'')+(L2(b)?'':seloCnpj(b))}<div class="linha-dig">${h(b.linha)}</div></div><div class="r">${din(b.valor)}</div>
  <div class="acoes">${pg?'':b.cnpj_status==='conferir'?E.lojas.map((l,i)=>`<button class="btn ${i?'l2':''}" data-a="cnpjok" data-c="${l.cnpj}">${h(l.nome)}</button>`).join(''):G()?'<button class="btn pg" data-a="pagar">Marcar pago</button>':''}
  ${pg&&!G()?'':`<details class="menu"><summary class="btn" aria-label="Mais opções de ${h(n)}">Mais</summary><div>${pg?'<button data-a="despagar">Desfazer pagamento</button>':(b.cnpj_status==='conferir'?'<button data-a="cnpjoutro">É de outro CNPJ</button>':'')+'<button data-a="editar">Editar dados</button>'+(G()&&b.cnpj_status==='conferir'?'<button data-a="pagar">Marcar pago</button>':'')}</div></details>`}</div></div>`}
const secao=(c,t,l,tot=true)=>l.length?`<section class="grupo ${c}"><h2>${t}<span>${l.length} ${l.length>1?'boletos':'boleto'}${tot?', '+din(soma(l)):''}</span></h2><div class="lista">${l.map(linha).join('')}</div></section>`:'';
function desenha(){const c=$('#corpo');if(!c)return;const ab=L.filter(b=>!b.pago_em),conf=ab.filter(b=>b.cnpj_status==='conferir').length;
  const barraC=conf?`<div class="conf"><span><b>${conf}</b> sem CNPJ conferido. Olhe o nome e o CNPJ do pagador no papel.</span><div class="acoes">${E.lojas.map(l=>`<button class="btn" data-a="cnpjtodos" data-c="${l.cnpj}">Todos são da ${h(l.nome)}</button>`).join('')}</div></div>`:'';
  if(!G()){c.innerHTML=barraC+(secao('','Lançados hoje por você',[...L].sort((a,b)=>b.id-a.id))||'<div class="lista vazio">Nenhum boleto lançado hoje. Bipe o primeiro.</div>');return}
  const num=busca.replace(/[^\d]/g,''),sim=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),alvo=sim(busca.trim()),daLoja=b=>!loja||b.cnpj===loja;
  const bate=b=>daLoja(b)&&(!alvo||sim([b.fornecedor,b.banco,b.parcela,b.obs].join(' ')).includes(alvo)||(num&&String(b.valor??'').startsWith(num)));
  const g=grupos(ab.filter(daLoja)),sem=[...g.h,...g.a,...g.s],tudo=[...g.v,...sem,...g.p,...g.d];
  const card=(k,t,l)=>`<div class="${k}"><span>${t}</span><b>${din(soma(l))}</b><small>${l.length} ${l.length===1?'boleto':'boletos'}</small></div>`;
  $('#topo').innerHTML=`<div class="so-papel"><b>Boletos da Semana, Farmácia Bem Estar</b><br>${E.lojas.map(l=>`${h(l.nome)}: CNPJ ${cnpjF(l.cnpj)}`).join('. ')}. Impresso em ${brA(hoje)}</div><div class="resumo">${card(g.v.length?'v':'','Vencidos',g.v)}${card(g.h.length?'h':'','Vence hoje',g.h)}${card('','De hoje até domingo',sem)}${card('','Total em aberto',tudo)}</div>${tudo.length&&!loja?`<p class="split">Total por loja: ${partes(tudo).map(x=>`<span><b>${h(x[0])}</b> ${din(soma(x[1]))}</span>`).join('')}</p>`:''}`;
  let x=`<div class="barra"><div class="abas"><button class="btn" data-a="aberto" aria-pressed="${aba==='aberto'}">A pagar</button><button class="btn" data-a="pagos" aria-pressed="${aba==='pagos'}">Pagos</button></div><div class="acoes"><button class="btn pri" data-a="zap">Mensagem do WhatsApp</button><button class="btn" data-a="imprimir">Imprimir</button><button class="btn" data-a="csv">Excel (CSV)</button></div></div>`;
  if(aba==='pagos')x+=secao('','Pagos nos últimos 90 dias',L.filter(b=>b.pago_em&&bate(b)).sort((a,b)=>b.pago_em.localeCompare(a.pago_em)))||'<div class="lista vazio">Nenhum boleto pago aqui.</div>';
  else{const g=grupos(ab.filter(bate)),nada=busca||loja?`<div class="lista vazio">Nenhum boleto encontrado com esse filtro. <button class="lnk" data-a="limpar">Mostrar todos</button></div>`:'<div class="lista vazio">Nenhum boleto em aberto. Bipe o primeiro.</div>';x+=barraC+(secao('v','Vencidos',g.v)+secao('h','Vence hoje',g.h)+secao('o','Outro CNPJ, não entra no total',g.o)+secao('','Falta completar data ou valor',g.x,false)+secao('','Amanhã',g.a)+secao('','Até domingo',g.s)+secao('','Semana que vem',g.p)+secao('','Depois',g.d)||nada)}
  c.innerHTML=x}

function abre(t,fn){jan.innerHTML=t;if(!jan.open)jan.showModal();const f=$('form',jan);if(f&&fn)f.onsubmit=e=>{e.preventDefault();enviar(f,()=>fn(f))}}
jan.addEventListener('close',()=>setTimeout(focar));jan.addEventListener('click',e=>{if(e.target.dataset.fecha!=null)jan.close()});
const pe=(t,ex='')=>`<p class="erro"></p><div class="pe">${ex}<button type="button" class="btn" data-fecha>Cancelar</button><button type="submit" class="btn pri">${t}</button></div>`;
const feito=async m=>{jan.close();await carregar();if(m)recado(m)};
function formBoleto(b){const novo=!b;b??={fornecedor:'',parcela:'',obs:'',vencimento:'',valor:null};
  abre(`<h2>${novo?'Lançar sem código':'Editar boleto'}</h2><form><label>Fornecedor<input name="f" list="forn" maxlength="80" value="${h(b.fornecedor)}" ${novo?'required':''}></label><datalist id="forn">${forn.map(x=>`<option value="${h(x)}">`).join('')}</datalist>
  <div class="dois"><label>Vencimento<input name="v" type="date" value="${h(b.vencimento||'')}" ${novo?'required':''}></label><label>Valor<input name="r" inputmode="decimal" placeholder="0,00" value="${b.valor?(b.valor/100).toLocaleString('pt-BR',{minimumFractionDigits:2}):''}" ${novo?'required':''}></label></div>
  <div class="dois"><label>Parcela <small>ex.: 2/3</small><input name="p" maxlength="20" value="${h(b.parcela)}"></label><label>Observação<input name="o" maxlength="200" value="${h(b.obs)}"></label></div>${b.linha?`<label>Números do boleto<input readonly value="${h(b.linha)}"></label>`:''}
  ${!novo?`<p class="dica">${b.cnpj?'Pagador: '+(lojaDe(b)?h(lojaDe(b))+', ':'')+'CNPJ '+cnpjF(b.cnpj):'CNPJ do pagador ainda não conferido.'}</p>`:''}${pe('Salvar',!novo?(b.cnpj?'<button type="button" class="btn" id="rec">Refazer CNPJ</button>':'')+(G()?'<button type="button" class="btn ruim" id="exc">Excluir</button>':''):'')}</form>`,
  async f=>{const d={id:b.id,fornecedor:f.f.value,vencimento:f.v.value,valor:lerValor(f.r.value),parcela:f.p.value,obs:f.o.value};await api(novo?'manual':'editar',d);await feito('Salvo.')});
  if($('#exc'))$('#exc').onclick=()=>abre(`<h2>Excluir este boleto?</h2><p>${h(b.fornecedor||b.banco)}, ${din(b.valor)}, vencimento ${brA(b.vencimento)||'sem data'}.</p><form>${pe('Excluir')}</form>`,async()=>{await api('excluir',{id:b.id});await feito('Excluído.')});
  if($('#rec'))$('#rec').onclick=async()=>{try{await api('cnpj',{ids:[b.id],cnpj:''});await feito()}catch(e){falha(e)}}}
function zap(){const sx=[5,6,0].includes(D(hoje).getDay());
  abre(`<h2>Mensagem do WhatsApp</h2><p class="dica">Vai com as duas lojas, sempre separadas.</p><label>Período<select id="per"><option value="s">Esta semana</option><option value="p" ${sx?'selected':''}>Até o fim da semana que vem</option><option value="t">Todos em aberto</option></select></label><label class="marcar"><input type="checkbox" id="lin"> Incluir os números para pagar</label><label>Mensagem<textarea id="msg" rows="13"></textarea></label><div class="pe"><button class="btn" data-fecha>Fechar</button><button class="btn" id="abz">Abrir WhatsApp</button><button class="btn pri" id="cop">Copiar</button></div>`);
  const m=()=>$('#msg').value=mensagem($('#per').value,$('#lin').checked);$('#per').onchange=$('#lin').onchange=m;m();
  $('#cop').onclick=async()=>{try{await navigator.clipboard.writeText($('#msg').value)}catch{$('#msg').select();document.execCommand('copy')}recado('Mensagem copiada.');jan.close()};
  $('#abz').onclick=()=>window.open('https://wa.me/?text='+encodeURIComponent($('#msg').value),'_blank','noopener')}
function mensagem(per,lin){const g=grupos(),it=b=>`• ${L2(b)?'🟡 *'+lojaDe(b).toUpperCase()+'* ':''}${b.fornecedor||'Fornecedor não informado ('+b.banco+')'}${b.parcela?' ('+b.parcela+')':''}: ${din(b.valor)}${b.cnpj_status==='conferir'?' _(conferir CNPJ)_':''}${b.aviso?'\n  '+b.aviso:''}${lin&&b.linha?'\n  '+b.linha:''}`;
  const bl=(t,l)=>l.length?`\n*${t}*\n${l.map(it).join('\n')}\nTotal: *${din(soma(l))}*\n`:'';
  const res=[...g.a,...g.s,...(per!=='s'?g.p:[]),...(per==='t'?g.d:[])],ds=[...new Set(res.map(b=>b.vencimento))];
  let t=`*BOLETOS DA SEMANA*\nFarmácia Bem Estar\nAtualizado em ${brA(hoje)}\n`+bl('🔴 VENCIDOS',g.v.map(b=>({...b,fornecedor:(b.fornecedor||'Fornecedor não informado')+', venceu '+br(b.vencimento)})))+bl('🟠 VENCE HOJE, '+br(hoje),g.h);
  for(const d of ds)t+=bl(`📅 ${dia(d).toUpperCase()}, ${br(d)}`,res.filter(b=>b.vencimento===d));
  const todos=[...g.v,...g.h,...res];t+=todos.length?`\n*TOTAL GERAL: ${din(soma(todos))}* (${todos.length} ${todos.length===1?'boleto':'boletos'})\n${partes(todos).map(x=>`${x[0]}: ${din(soma(x[1]))}`).join('\n')}\n`:'\nNenhum boleto para pagar neste período.\n';
  if(g.x.length)t+=`\n⚠️ *Falta data ou valor:*\n${g.x.map(b=>`• ${L2(b)?'🟡 *'+lojaDe(b).toUpperCase()+'* ':''}${b.fornecedor||b.banco}: ${b.vencimento?br(b.vencimento):'sem data'}, ${din(b.valor)}`).join('\n')}\n`;
  if(g.o.length)t+=`\n⛔ *OUTRO CNPJ, fora do total:*\n${g.o.map(b=>`• ${L2(b)?'🟡 *'+lojaDe(b).toUpperCase()+'* ':''}${b.fornecedor||b.banco}: ${din(b.valor)}${b.vencimento?', vence '+br(b.vencimento):''}\n  CNPJ ${cnpjF(b.cnpj)}`).join('\n')}\n`;return t.trim()}
function csv(){const s=v=>{v=String(v??'');if(/^[=+\-@\t]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};
  const st={outro:'OUTRO CNPJ',conferir:'A conferir'},r=[['Vencimento','Fornecedor','Parcela','Valor','Banco','CNPJ pagador','Situação do CNPJ','Pago em','Lançado por','Observação','Números']];
  for(const b of L)r.push([brA(b.vencimento),b.fornecedor,b.parcela,b.valor==null?'':(b.valor/100).toFixed(2).replace('.',','),b.banco,b.cnpj?cnpjF(b.cnpj):'',lojaDe(b)||st[b.cnpj_status],brA(b.pago_em),b.por,b.obs,b.linha]);
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+r.map(l=>l.map(s).join(';')).join('\r\n')],{type:'text/csv'}));a.download=`boletos-${hoje}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
async function ajustes(){let a;try{a=await api('ajustes')}catch(e){return falha(e)}
  abre(`<h2>Ajustes</h2><form><label>Nomes da gestão <small>um por linha</small><textarea name="nomes_gestao" rows="2" required>${h(a.gestao.join('\n'))}</textarea></label><label>Nomes da equipe <small>um por linha</small><textarea name="nomes_equipe" rows="5">${h(a.equipe.join('\n'))}</textarea></label><h3>Trocar senhas</h3><p class="dica">Deixe em branco para não mudar. Ao trocar, quem usa a senha antiga sai na hora.</p><label>Nova senha da equipe<input type="password" name="equipe" minlength="8" autocomplete="new-password"></label><label>Nova senha da gestão<input type="password" name="gestao" minlength="8" autocomplete="new-password"></label><label>Senha atual da gestão <small>para confirmar</small><input type="password" name="atual" autocomplete="current-password" required></label>${pe('Salvar','<button type="button" class="btn" id="copia">Baixar cópia</button>')}</form>`,
  async f=>{await api('salvar_ajustes',Object.fromEntries(new FormData(f)));await feito('Ajustes salvos.')});$('#copia').onclick=()=>location.href='api.php?acao=copia'}

app.addEventListener('click',async e=>{const bt=e.target.closest('[data-a]'),mn=e.target.closest('.menu');app.querySelectorAll('.menu[open]').forEach(m=>{if(m!==mn||bt)m.open=false});if(mn&&!bt)return;if(!bt){if(!e.target.closest('input,button,textarea,select,a')&&!String(getSelection()))focar();return}
  const id=+bt.closest('[data-id]')?.dataset.id,b=L.find(x=>x.id===id),a=bt.dataset.a;
  try{switch(a){
    case'sair':await api('sair');L=[];inicio();break;case'ajustes':ajustes();break;case'manual':formBoleto();break;case'editar':formBoleto(b);break;
    case'loja':loja=bt.dataset.v;app.querySelectorAll('[data-a=loja]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.v===loja));desenha();break;case'limpar':busca=$('#busca').value='';app.querySelector('[data-a=loja]').click();break;
    case'aberto':case'pagos':aba=a;desenha();focar();break;case'zap':zap();break;case'imprimir':print();break;case'csv':csv();break;
    case'cnpjok':bt.disabled=true;await api('cnpj',{ids:[id],cnpj:bt.dataset.c});await carregar();focar();break;
    case'cnpjoutro':abre(`<h2>Boleto de outro CNPJ</h2><p>Digite o CNPJ do <b>pagador</b> que está no papel.</p><form><label>CNPJ do pagador<input name="c" inputmode="numeric" autocomplete="off" required></label>${pe('Separar boleto')}</form>`,async f=>{const c=f.c.value.replace(/\D/g,'');await api('cnpj',{ids:[id],cnpj:c||'0'});const lj=E.lojas.find(l=>l.cnpj===c);await feito(lj?`Esse é o CNPJ da ${lj.nome}. Ficou conferido.`:'Separado como outro CNPJ.')});break;
    case'cnpjtodos':{const lj=E.lojas.find(l=>l.cnpj===bt.dataset.c),ids=L.filter(x=>!x.pago_em&&x.cnpj_status==='conferir').map(x=>x.id);abre(`<h2>Confirmar ${ids.length} ${ids.length>1?'boletos':'boleto'}?</h2><p>Só confirme se você olhou no papel e o pagador de todos é a ${h(lj.nome)}, CNPJ ${cnpjF(lj.cnpj)}.</p><form>${pe('Conferi, são da '+h(lj.nome))}</form>`,async()=>{await api('cnpj',{ids,cnpj:lj.cnpj});await feito('CNPJ conferido.')});break}
    case'pagar':abre(`<h2>Marcar como pago</h2><p>${h(b.fornecedor||b.banco)}, ${din(b.valor)}</p>${b.cnpj_status==='outro'?'<p class="erro">Atenção: este boleto é de outro CNPJ.</p>':''}<form><label>Data do pagamento<input type="date" name="d" value="${hoje}" max="${hoje}" required></label>${pe(b.cnpj_status==='outro'?'Marcar mesmo assim':'Marcar como pago')}</form>`,async f=>{await api('pagar',{id,pago:true,data:f.d.value,mesmo_assim:b.cnpj_status==='outro'});await feito('Marcado como pago.')});break;
    case'despagar':await api('pagar',{id,pago:false});await carregar();recado('Voltou para A pagar.');break}}catch(err){falha(err);bt.disabled=false}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&E.nome&&$('#corpo')&&!jan.open)carregar()});
setInterval(()=>{if(!document.hidden&&E.nome&&$('#corpo')&&!jan.open&&!rodando&&!$('.menu[open]'))carregar()},60000);
document.addEventListener('keydown',e=>{if(e.key==='Escape')app.querySelectorAll('.menu[open]').forEach(m=>{m.open=false;$('summary',m).focus()})});
inicio();
