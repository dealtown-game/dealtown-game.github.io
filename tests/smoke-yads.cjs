// Реклама Яндекса на нашем сайте: выключена без номеров блоков, ролик только по кнопке, жетоны только за досмотр.
// Код Яндекса подменён. node tests/smoke-yads.cjs (нужен dist-test). BM_CHROME: путь к браузеру, если нет Edge. BM_SHOT: папка для снимков
const {chromium}=require('playwright-core');const serve=require('./serve.js');
let bad=0;const ok=(c,t,x)=>{console.log((c?'ОК ':'СБОЙ ')+t+(c?'':' '+JSON.stringify(x)));if(!c)bad++};
const FAKE=`window.__calls=[];window.Ya={Context:{AdvManager:{render(o){window.__calls.push({id:o.blockId,type:o.type,platform:o.platform});
 setTimeout(()=>{o.onError({type:'warning'});const m=window.__mode;if(m==='error')o.onError({type:'error'});else o.onRewarded(m==='yes')},50)}}}};
 (window.yaContextCb||[]).forEach(f=>f());window.yaContextCb={push:f=>f()};`;
(async()=>{const srv=await serve(),b=await chromium.launch(process.env.BM_CHROME?{executablePath:process.env.BM_CHROME}:{channel:'msedge'});
 async function open(tag,ids,o={}){const ctx=await b.newContext({viewport:o.touch?{width:390,height:844}:{width:1280,height:860},hasTouch:!!o.touch,isMobile:!!o.touch}),p=await ctx.newPage();
  p.errs=[];p.ya=0;p.block=!!o.block;p.on('pageerror',e=>p.errs.push(e.message));
  await p.route(/^https?:\/\/(?!localhost)/,r=>{if(!/yandex\.ru\/ads\/system\/context\.js/.test(r.request().url()))return r.abort();p.ya++;return p.block?r.abort():r.fulfill({contentType:'text/javascript',body:FAKE})});
  await p.route('**/config.js',r=>r.fulfill({contentType:'text/javascript',body:'window.BM_CONFIG='+JSON.stringify({YANDEX_ADS:{rewarded:ids}})}));
  await p.addInitScript(()=>localStorage.setItem('bm-tut','1'));await p.goto(srv.url);await p.waitForSelector('#go');
  await p.evaluate(()=>document.getElementById('go').click());await p.waitForFunction(()=>window.__t('!!S'));return p}
 const T=(p,c)=>p.evaluate(x=>window.__t(x),c),end=async p=>{await T(p,'endGame()');await p.waitForFunction(()=>/Игра окончена/.test(document.getElementById('modal').innerText),null,{timeout:8000})};
 const click=async(p,mode)=>{await p.evaluate(m=>{window.__mode=m},mode);await p.click('#dblBtn');await p.waitForFunction(()=>!document.getElementById('dblBtn')||!document.getElementById('dblBtn').disabled)};
 const IDS={desktop:'R-A-1-1',touch:'R-A-1-2'};
 let p=await open('пусто',{desktop:'',touch:''});await end(p);ok(!await p.$('#dblBtn')&&p.ya===0,'без номеров блоков кнопки нет, код Яндекса не грузится');ok(!p.errs.length,'без ошибок',p.errs);await p.close();
 for(const touch of [false,true]){const tag=touch?'телефон: ':'компьютер: ';p=await open(tag,IDS,{touch});await end(p);
  ok(await p.isVisible('#dblBtn'),tag+'кнопка есть');ok(p.ya===0,tag+'до нажатия код Яндекса не загружен');
  if(process.env.BM_SHOT){await p.locator('#dblBtn').scrollIntoViewIfNeeded();await p.waitForTimeout(400);await p.screenshot({path:process.env.BM_SHOT+'/'+(touch?'phone':'pc')+'.png'})}
  const t0=await T(p,'tokLoad().n');await click(p,'no');ok(await T(p,'tokLoad().n')===t0&&!!await p.$('#dblBtn'),tag+'не досмотрел: жетонов нет');
  await click(p,'error');ok(await T(p,'tokLoad().n')===t0,tag+'ошибка показа: жетонов нет');
  await click(p,'yes');const t1=await T(p,'tokLoad().n');ok(t1===2*t0&&t0>0&&!await p.$('#dblBtn'),tag+'досмотрел: жетоны удвоены один раз',[t0,t1]);
  const c=await p.evaluate(()=>window.__calls);ok(p.ya===1&&c.every(x=>x.type==='rewarded'&&x.platform===(touch?'touch':'desktop')&&x.id===(touch?IDS.touch:IDS.desktop)),tag+'верный блок, код загружен один раз',c);
  ok(!p.errs.length,tag+'без ошибок',p.errs);await p.close()}
 p=await open('блокировщик',IDS,{block:true});await end(p);const t0=await T(p,'tokLoad().n');await click(p,'yes');ok(await T(p,'tokLoad().n')===t0&&/недоступна/.test(await p.textContent('#dblMsg')),'блокировщик: игра жива, жетонов нет');
 p.block=false;await click(p,'yes');ok(await T(p,'tokLoad().n')===2*t0,'после сбоя повторное нажатие работает');ok(!p.errs.length,'блокировщик: без ошибок',p.errs);await p.close();
 p=await open('предел',IDS);await T(p,'tokAdd(119)');await end(p);ok(!await p.$('#dblBtn'),'суточный предел: ролик не предлагается');await p.close();
 await b.close();srv.close();console.log(bad?'ПРОВАЛ: '+bad:'smoke-yads пройден');process.exit(bad?1:0)})().catch(e=>{console.log(e);process.exit(1)});
