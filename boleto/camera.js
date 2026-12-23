'use strict';
/* Leitura do código de barras pela câmera ou por foto. A imagem não sai do aparelho. */
let camPronto,camFluxo=null,camVolta=0;
const camMotor=()=>camPronto??=(async()=>{
  if(!window.ZXingWASM)await new Promise((ok,ruim)=>{const s=document.createElement('script');s.src='leitor/zxing.js';s.onload=ok;s.onerror=()=>ruim(Error('Não consegui abrir o leitor.'));document.head.append(s)});
  const r=await fetch('leitor/zxing_reader.wasm');if(!r.ok)throw Error('Não consegui abrir o leitor.');
  await ZXingWASM.prepareZXingModule({overrides:{wasmBinary:await r.arrayBuffer()},fireImmediately:true})})().catch(e=>{camPronto=null;throw e});
/* Só aceita 44 números com o dígito verificador certo: leitura torta é ignorada */
function camVale(t){if(!/^\d{44}$/.test(t))return false;
  const m10=s=>{let t=0,p=2;for(const c of[...s].reverse()){const x=c*p;t+=(x/10|0)+x%10;p=3-p}return(10-t%10)%10},r11=s=>[...s].reverse().reduce((t,c,i)=>t+c*(2+i%8),0)%11;
  if(t[0]==='8'){const s=t.slice(0,3)+t.slice(4),r=r11(s);return '67'.includes(t[2])?m10(s)==t[3]:'89'.includes(t[2])&&(r<2?0:11-r)==t[3]}
  const d=11-r11(t.slice(0,4)+t.slice(5));return (d>9?1:d)==t[4]}
async function camLer(img){const r=await ZXingWASM.readBarcodes(img,{formats:['ITF'],tryHarder:true,tryRotate:true,tryInvert:false,maxNumberOfSymbols:4});return r.map(x=>x.text.replace(/\D/g,'')).find(camVale)||null}
function camPara(){camVolta++;camFluxo?.getTracks().forEach(t=>t.stop());camFluxo=null}
const camDiz=(t,c='')=>{const e=$('#camres');if(e){e.className=c;e.innerHTML=t}};
async function camLanca(cod){camDiz('Lançando…');try{const{boleto:b}=await api('bipar',{codigo:cod});L.push(b);const at=!b.vencimento||!b.valor||b.pagar_ate<=hoje;bip(at?'aviso':'ok');try{navigator.vibrate?.(at?[90,60,90]:90)}catch{}
    ultimo(b);desenha();const s=!b.vencimento?'Falta o vencimento':b.pagar_ate<hoje?'VENCIDO em '+br(b.vencimento):b.vencimento===hoje?'VENCE HOJE':'Vence '+br(b.vencimento);
    camDiz(`<strong>${s}, ${din(b.valor)}</strong><span>${b.fornecedor?h(b.fornecedor)+(b.sugerido?' (sugerido)':'')+', ':''}${h(b.banco)}. De quem é este boleto?</span><div class="acoes">${E.lojas.map(l=>`<button type="button" class="btn" data-cam="${l.cnpj}">${h(l.nome)}</button>`).join('')}<button type="button" class="btn ruim" data-cam="outro">Outro CNPJ</button></div>`,at?'u-aviso':'u-ok');
    $('#camres').querySelectorAll('[data-cam]').forEach(x=>x.onclick=async()=>{if(x.dataset.cam==='outro'){camPara();jan.close();app.querySelector(`#ultimo [data-a=cnpjoutro]`)?.click();return}
      try{await api('cnpj',{ids:[b.id],cnpj:x.dataset.cam});camDiz(`<strong>${h(x.textContent)} marcada.</strong><span>Pode ler o próximo.</span>`,'u-ok');carregar()}catch(e){camDiz(h(e.message),'u-erro')}})}
  catch(e){bip('erro');camDiz(`<strong>${h(e.message)}</strong>`,'u-erro');if(e.st===401){camPara();falha(e)}}}
async function camera(){
  abre(`<h2>Ler com a câmera</h2><div id="camcx"><video id="camv" playsinline muted hidden></video><div id="camlinha" hidden></div></div><p class="dica" id="camdica">Abrindo a câmera…</p><div id="camres" aria-live="polite"></div>
  <div class="pe"><button type="button" class="btn" id="camluz" hidden>Lanterna</button><label class="btn" id="camfoto">Usar foto<input type="file" accept="image/*"></label><button type="button" class="btn pri" data-fecha>Terminar</button></div>`);
  $('#camfoto input').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;camDiz('Lendo a foto…');try{await camMotor();const i=await createImageBitmap(f),k=Math.min(1,3200/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*k;c.height=i.height*k;const x=c.getContext('2d');x.drawImage(i,0,0,c.width,c.height);
      const t=await camLer(x.getImageData(0,0,c.width,c.height));t?await camLanca(t):camDiz('<strong>Não achei o código nessa foto.</strong><span>Chegue mais perto só das barras, com boa luz e sem dobra.</span>','u-aviso')}catch(er){camDiz(h(er.message||'Não consegui abrir a foto.'),'u-erro')}};
  const eu=++camVolta;
  try{if(!navigator.mediaDevices?.getUserMedia)throw Error();
    const fl=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}}});
    if(eu!==camVolta||!jan.open){fl.getTracks().forEach(t=>t.stop());return}
    camFluxo=fl;const v=$('#camv');v.srcObject=fl;v.hidden=$('#camlinha').hidden=false;await v.play();const tr=fl.getVideoTracks()[0];
    if(tr.getCapabilities?.().torch){let on=false;$('#camluz').hidden=false;$('#camluz').onclick=()=>{on=!on;tr.applyConstraints({advanced:[{torch:on}]}).catch(()=>{})}}
    await camMotor();if(eu!==camVolta)return;$('#camdica').textContent='Deite o celular e encaixe as barras inteiras na linha vermelha.';
    const c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true});let ant='',quando=0;
    while(eu===camVolta&&jan.open){if(v.videoWidth&&!document.hidden){c.width=v.videoWidth;c.height=v.videoHeight;x.drawImage(v,0,0);let t=null;try{t=await camLer(x.getImageData(0,0,c.width,c.height))}catch{}
        if(t&&eu===camVolta){const n=performance.now();if(t!==ant){ant=t;quando=n;await camLanca(t)}else quando=n}else if(performance.now()-quando>4000)ant=''}
      await new Promise(r=>setTimeout(r,120))}
  }catch(e){if(eu===camVolta&&jan.open){camPara();const d=$('#camdica');d.textContent=e?.name==='NotAllowedError'?'A câmera está bloqueada. Libere nas permissões do navegador ou toque em Usar foto.':'A câmera ao vivo não abriu aqui. Toque em Usar foto.';d.classList.add('parado')}}}
jan.addEventListener('close',camPara);
app.addEventListener('click',e=>{if(e.target.closest('[data-a=camera]'))camera()});
