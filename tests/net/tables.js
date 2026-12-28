// Столы: список, посадка вместо бота, уход и возврат, закрытая комната, свой стол. LocalTransport, вкладки одного браузера. node net/tables.js (из папки tests, нужен dist-test)
const {chromium}=require('playwright-core');const fs=require('fs'),path=require('path'),serve=require('../serve.js');
const OUT=path.join(__dirname,'..','shots','tables');fs.mkdirSync(OUT,{recursive:true});
let bad=0;const ok=(c,m,x)=>{console.log((c?'ОК ':'СБОЙ ')+m+(c?'':' '+JSON.stringify(x)));if(!c)bad++};
(async()=>{const srv=await serve(),b=await chromium.launch({channel:'msedge'}),errs=[];
 const T=(p,c)=>p.evaluate(x=>window.__t(x),c);
 const wait=async(p,js,ms=15000)=>{try{await p.waitForFunction(x=>{try{return!!window.__t(x)}catch(e){return false}},js,{timeout:ms});return true}catch(e){return false}};
 const world=async(size,time)=>{const ctx=await b.newContext({viewport:size||{width:1300,height:950}});return{ctx,open:async()=>{const p=await ctx.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&!/Failed to load/.test(m.text())&&errs.push(m.text()));
  await p.addInitScript(t=>{Object.assign(window,{BM_PING_SECONDS:1,BM_BEAT_SECONDS:1},t);localStorage.setItem('bm-anim',JSON.stringify({move:'o',dice:'o',build:'o'}));localStorage.setItem('bm-tut','1');localStorage.setItem('bm-arch',JSON.stringify([{id:'old',fin:true,rounds:8}]))},time||{});
  await p.route(/^https?:\/\/(?!localhost)/,r=>r.abort());await p.goto(srv.url+'?local');await p.waitForFunction(()=>typeof window.__t==='function');await p.waitForTimeout(500);
  if(await p.evaluate(()=>!!document.getElementById('netYes')))await p.click('#netBack');return p}}};
 /* ход у ведущего, боты стоят */
 const calm="clearTimeout(botAct.w);clearTimeout(botAct.end);botAct.end=0;S.debts=[];S.trq=null;S.au=null;S.offer=null;S.again=false;S.turn=0;S.phase='roll';S.round=2;render();netPublish();0";
 const text=p=>p.evaluate(()=>document.getElementById('netbody').innerText);

 {const w=await world(),A=await w.open(),B=await w.open(),C=await w.open();
  await A.click('#tablesBtn');await A.waitForSelector('.tb0');ok(/Сейчас никто не играет/.test(await text(A)),'пусто: честная надпись и свой стол');await A.screenshot({path:OUT+'/empty.png'});
  await A.fill('#netName','Алиса');await A.click('#tablesOwn');ok(await wait(A,'!!S&&NET.host&&S.ps.length===4&&S.ps.filter(p=>p.bot).length===3'),'свой стол: партия с тремя ботами идёт сразу');
  await T(A,calm);await T(A,"S.own={5:{o:1,br:0,m:false},6:{o:1,br:0,m:true}};S.ps[1].cash=1234;render();netPublish();0");await A.waitForTimeout(400);
  await B.click('#tablesBtn');await B.waitForSelector('.tb');const row=await B.evaluate(()=>document.querySelector('.tb').innerText);ok(/Алиса и 3 бота/.test(row)&&/Круг 2 из 12/.test(row)&&/3 места/.test(row),'стол в списке',row);await B.screenshot({path:OUT+'/list.png'});
  await B.fill('#netName','Боря');await B.click('[data-room]');await B.waitForSelector('[data-pid="1"]');ok(/1 234 000/.test((await text(B)).replace(/\u00a0/g,' '))&&/в залоге/.test(await text(B)),'видно деньги и компании бота');await B.screenshot({path:OUT+'/seats.png'});
  /* ход бота: ждём */
  await T(A,"S.turn=1;S.phase='end';UI.rolling=true;netPublish();0");await B.click('[data-pid="1"]');await B.waitForTimeout(900);ok(await T(A,'S.ps[1].bot')&&/Садимся за стол/.test(await text(B)),'пока ходит бот, посадка ждёт');
  await T(A,"UI.rolling=false;"+calm);ok(await wait(B,'!!S&&NET.me===1&&!S.ps[1].bot'),'после хода бота место наше');
  const st=await T(A,'[S.ps[1].name,S.ps[1].cash,S.own[5].o,NET.seats.list[1].name,NET.seats.list[1].pid]');ok(JSON.stringify(st)===JSON.stringify(['Боря',1234,1,'Боря',1]),'деньги и компании бота достались игроку',st);
  ok(await B.evaluate(()=>document.getElementById('netov').hidden&&document.getElementById('setup').hidden),'у севшего открыто поле');await B.screenshot({path:OUT+'/seated.png'});
  await T(A,"S.turn=1;S.phase='roll';render();netPublish();0");await wait(B,'S.turn===1');await T(B,"dispatch({t:'roll',one:true});0");ok(await wait(A,'S.spin&&S.spin.n>0&&!S.ps[1].bot&&S.ps[1].pos!==0',9000),'севший сам бросил кубики');await wait(A,'!UI.rolling');await T(A,calm);
  /* двое на одно место */
  const D=await w.open();for(const [p,n] of [[C,'Вика'],[D,'Глеб']]){await p.click('#tablesBtn');await p.waitForSelector('[data-room]');await p.fill('#netName',n);await p.click('[data-room]');await p.waitForSelector('[data-pid="2"]')}
  await Promise.all([C.click('[data-pid="2"]'),D.click('[data-pid="2"]')]);await wait(A,'!S.ps[2].bot');await A.waitForTimeout(1500);
  const cin=await T(C,'NET.on&&NET.me===2'),din=await T(D,'NET.on&&NET.me===2');ok(cin!==din,'на одно место сел ровно один',[cin,din]);const L=cin?D:C;ok(/место только что заняли/.test(await text(L))&&await T(L,'!NET.on'),'второму сказали, что место заняли',await text(L));
  /* гость ушёл: место сразу у бота, стол снова открыт */
  await B.click('#homeBtn');await B.click('#askYes');ok(await wait(A,'S.ps[1].bot',5000)&&await T(A,"S.log.some(t=>/вышел из партии/.test(t))"),'ушёл: место сразу у бота');await T(A,calm);await A.waitForTimeout(400);
  ok(await T(A,'NET.seats.tb.o')===2,'место снова открыто',await T(A,'NET.seats.tb'));
  /* вторая половина партии: стола в списке нет */
  await T(A,'S.round=7;render();netPublish();0');await A.waitForTimeout(500);await B.click('#tablesBtn');await B.waitForSelector('.tbx');const cl=await text(B);ok(/Круг 7 из 12/.test(cl)&&/Подсесть уже нельзя/.test(cl)&&!await B.$('[data-room]')&&await B.$('.tbh'),'вторая половина партии: стол виден, сесть нельзя',cl);await B.screenshot({path:OUT+'/closed.png'});
  await T(A,'S.over=true;netPublish();0');await B.waitForSelector('.tb0',{timeout:9000});ok(true,'партия кончилась: стола в списке нет');await T(A,'S.over=false;0');
  await T(A,calm);await A.waitForTimeout(500);await w.ctx.close()}

 {const w=await world(null,{BM_TURN_SECONDS:1,BM_TURN_EXTRA:1}),A=await w.open(),B=await w.open();
  /* комната с друзьями закрыта; по коду в идущую партию сесть можно; заменённый возвращается */
  await A.click('#netBtn');await A.fill('#netName','Хост');await A.click('#netCreate');await A.waitForSelector('#netRoomCode');const code=await A.textContent('#netRoomCode');await A.click('#netStart');await wait(A,'!!S');await T(A,calm);
  await B.click('#tablesBtn');await B.waitForSelector('.tb0');ok(true,'комнаты с друзьями в списке нет');await B.click('#netBack');
  await B.click('#netBtn');await B.fill('#netName','Друг');await B.fill('#netCode',code);await B.click('#netFind');await B.waitForSelector('[data-pid="3"]');await B.click('[data-pid="3"]');ok(await wait(B,'!!S&&NET.me===3'),'друг по коду сел в идущую партию');
  await T(A,calm);await T(A,"S.turn=3;S.phase='roll';render();netPublish();0");ok(await wait(B,'S.ps[3].bot&&NET.rep',20000),'друг не отвечал: играет бот');await T(A,'UI.rolling=false;'+calm);await B.click('#netRet');ok(await wait(B,'!S.ps[3].bot&&!NET.rep')&&await B.evaluate(()=>document.getElementById('netov').hidden),'«Вернуться за стол»: место снова наше');
  await w.ctx.close()}

 {const w=await world(),A=await w.open(),B=await w.open();
  /* галочка «Пускать всех»: виден до старта, садимся без кода */
  await A.click('#netBtn');await A.fill('#netName','Хост');await A.check('#netOpenT');await A.click('#netCreate');await A.waitForSelector('#netRoomCode');await A.waitForTimeout(400);
  await B.click('#tablesBtn');await B.waitForSelector('.tb');await B.fill('#netName','Прохожий');await B.click('[data-room]');ok(await wait(A,'NET.seats.list.some(x=>x&&x.name==="Прохожий")'),'открытая комната видна до старта, прохожий сел без кода');
  await A.click('#netStart');ok(await wait(B,'!!S&&NET.me!==null'),'партия началась у обоих');
  await T(A,calm);await B.click('#homeBtn');await B.click('#askYes');await wait(A,'S.ps[1].bot');await A.click('#homeBtn');await A.click('#askYes');await B.click('#tablesBtn');await B.waitForSelector('.tb0');ok(true,'ведущий ушёл последним: стол сразу пропал из списка');await w.ctx.close()}

 for(const [W,H] of [[1920,1080],[1280,720],[390,844],[360,740]])for(const save of [0,1]){const w=await world({width:W,height:H}),A=await w.open();
  if(save){await T(A,"document.getElementById('go').click();0");await wait(A,'!!S');if(W<=600)await A.click('#mnav [data-tab="menu"]');await A.click('#homeBtn');await A.click('#askYes');await A.waitForSelector('#resume')}
  const m=await A.evaluate(()=>{const s=document.querySelector('.sdlg'),v=['resume','netQuick','tablesBtn','netBtn','go']/* блиц и быстрая партия лежат в «Меню» */.map(i=>document.getElementById(i)).filter(e=>!e.hidden).map(e=>[e.id,e.getBoundingClientRect(),e.scrollWidth>e.clientWidth+1]);
   return{scroll:s.scrollHeight-s.clientHeight,doc:document.documentElement.scrollHeight-innerHeight,cut:v.filter(x=>x[2]).map(x=>x[0]),low:v.filter(x=>x[1].bottom>innerHeight).map(x=>x[0]),over:v.filter((x,i)=>i&&x[1].top<v[i-1][1].top-1).map(x=>x[0])}});
  ok(!m.cut.length&&!m.over.length&&!m.low.length,W+'x'+H+(save?' с незаконченной партией':'')+': кнопки целиком на первом экране',m);await A.screenshot({path:OUT+'/home-'+W+(save?'-save':'')+'.png'});
  if(!save){await A.click('#tablesBtn');await A.waitForSelector('.tb0')}await w.ctx.close()}
 ok(!errs.length,'консоль без ошибок',errs.slice(0,4));
 await b.close();srv.close();console.log(bad?'ПРОВАЛ: '+bad:'столы пройдены');process.exit(bad?1:0)})().catch(e=>{console.log(e);process.exit(1)});
