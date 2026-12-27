/* Поле из игры для блока «Как играть» на лендинге: снимает живое поле пробной сборки.
   BM_TEST=1 npx vite build --outDir dist-test; node tools/skin/landing-board.cjs <папка>
   board.png с названиями и ценами, board-m.png для телефона: только рисунки. */
const {chromium}=require(process.env.PW||'playwright'),path=require('path'),serve=require('../../tests/serve.js');
const OUT=process.argv[2]||'.';
const PHONE=`.board .c>b,.board .c .pz,.board .c small{display:none!important}
body .board .c.c.c .art{width:80%!important;max-width:none!important;height:auto!important;max-height:88%!important;opacity:1!important;margin:auto!important;grid-area:1/1/3/3!important}
body .board .c.c.c:not(.corner):not(.spc){justify-content:center!important}`;
(async()=>{const srv=await serve(),b=await chromium.launch();
 await Promise.all([['board',''],['board-m',PHONE]].map(async([n,css])=>{
  const p=await b.newPage({viewport:{width:1280,height:720},deviceScaleFactor:2});
  await p.route(/googleapis|gstatic|supabase|jsdelivr/,r=>r.abort());
  await p.addInitScript(()=>{localStorage.setItem('bm-tut','1');localStorage.setItem('bm-anim',JSON.stringify({move:'o',dice:'o',build:'o'}))});
  await p.goto(srv.url);await p.waitForTimeout(500);await p.evaluate(()=>document.getElementById('go').click());await p.waitForTimeout(600);
  await p.evaluate(()=>window.__t('clearTimeout(botAct.w);clearTimeout(botAct.end);S.league=0;frameFit();S.turn=0;S.phase="roll";S.debts=[];S.au=null;S.offer=null;S.spin=null;S.own={};Object.assign(S.price,S.ipo);Object.assign(S.prev,S.ipo);S.ps.forEach(q=>q.bot=false);document.getElementById("modal").hidden=true;render()'));
  /* фишки и панель хода убраны, подсветка клетки снята */
  await p.addStyleTag({content:'.board .mid>*,.tok,.token,.board .tk{visibility:hidden!important}*{animation:none!important;transition:none!important}'+css});
  await p.evaluate(()=>document.querySelectorAll('.board .c').forEach(c=>c.classList.remove('on','sel','tgt')));
  await p.waitForTimeout(300);
  const r=await p.evaluate(()=>{const e=document.querySelector('.board'),q=e.getBoundingClientRect(),s=getComputedStyle(e,'::before');return{x:q.x,y:q.y,w:q.width,h:q.height,in:s.inset,cls:[...new Set([...e.children].map(c=>c.className.split(' ')[0]+'#'+c.id.replace(/\d+/,'')))]}});console.log(n,JSON.stringify(r));
  await p.screenshot({path:path.join(OUT,n+'.png'),clip:{x:r.x-19,y:r.y-19,width:r.w+38,height:r.h+38}});await p.close()}));
 await b.close();srv.close()})().catch(e=>{console.error(e);process.exit(1)});
