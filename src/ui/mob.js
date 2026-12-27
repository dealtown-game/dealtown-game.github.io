/* Телефон вертикально (28.12): карточка клетки внутри поля, нижние вкладки, лента событий на чужом ходу, установка на экран телефона.
   Только вид: правила, цены и ходы здесь не меняются. Стили: src/styles/mobile.css. */
import {S,NET,UI,FX} from '../state/store.js';
import {hooks} from '../rules/hooks.js';
import {fmt,value,cur,groupOwned} from '../rules/math.js';
import {canBuild} from '../rules/actions.js';
import {buyCost} from '../rules/crisis.js';
import {tradesLeft} from '../rules/trade.js';
import {cells,OWN} from '../data/cells.js';
import {CORNER} from '../data/corner.js';
import {G} from '../data/board.js';
import {PLATFORM} from '../data/flags.js';
import {$,esc} from './dom.js';
import {PT,myTurn,rentOfSafe,viewer} from './common.js';
import {bldCard} from './buildings.js';
import {fxBusy,cellName} from './fx.js';
import {animMode} from './anim.js';
import {tutOn} from './tutorial.js';

const clean=t=>t.replace(/\u00ad/g,'');
/* клетка, с которой игрок сейчас имеет дело: нажатая пальцем или та, где стоит фишка */
const seen=p=>UI.mobSel!==null&&UI.mobSel!==undefined?UI.mobSel:p.pos;
export function cellCard(p,ahead){const i=seen(p),view=i!==p.pos,c=cells[i],o=S.own[i],ow=o?S.ps[o.o]:null,me=viewer();
 if(!view&&S.phase==='roll'){
  /* первый круг первой партии: вместо строки «Впереди» три шага, как выиграть */
  const first=tutOn()&&S.round===1&&myTurn();
  return{gc:'var(--gold)',h:'<div class="mc-roll">'+(first?'<ol class="mc-how"><li>Бросайте кубики</li><li>Покупайте компании</li><li>Соперники платят вам аренду</li></ol><p>Побеждает самый богатый</p>':myTurn()?ahead:'')+'</div>'}}
 let h='';
 if(c.g){const grp=cells.filter(x=>x.g===c.g),who=ow||me||p,n=grp.filter(x=>S.own[x.i]&&S.own[x.i].o===who.id).length;
  const rent=o?(o.m?0:rentOfSafe(i)):hooks.rentFree(i,me||p);
  h='<div class="mc-g">'+esc(G[c.g].n)+'</div><div class="mc-t">'+esc(clean(c.n))+'</div>'
   +'<div class="mc-m"><div class="mc-l">'
   +(ow?'<p class="mc-o"><i style="background:'+ow.col+'"></i>'+(me&&ow.id===me.id?'Ваша компания':esc(ow.name))+'</p>':'<p class="mc-o">Свободна</p>')
   +'<p>'+(ow?'Стоит':'Цена')+'<b>'+fmt(ow?value(i):buyCost(i))+'</b></p>'
   +'<p>Аренда<b>'+(o&&o.m?'в залоге':c.t==='ut'?'по кубикам':fmt(rent))+'</b></p></div><div class="mc-p">'+bldCard(i)+'</div></div>'
   +'<div class="mc-s"><span>'+grp.map((_,k)=>'<i'+(k<n?' class="on" style="background:'+who.col+'"':'')+'></i>').join('')+'</span>'+n+' из '+grp.length+' в отрасли</div>'}
 else{const l=CORNER[c.t]?[CORNER[c.t].n,CORNER[c.t].r]:{news:['Новости','Событие рынка: цены компаний меняются.'],case:['Случай','Деньги, штраф или новый приём.'],tax:[clean(c.n),'Платёж в казну: '+fmt(c.amt||0)]}[c.t]||[clean(c.n),''];
  h='<div class="mc-ev"><img src="assets/icons/'+c.t+'.webp" alt=""><div class="mc-t">'+esc(l[0])+'</div><p class="mc-x">'+esc(l[1])+'</p></div>'}
 /* нажатие на карточку открывает её целиком: аренда с домами, залог, цена дома */
 if(c.g)h+='<button type="button" class="mc-more" data-act="more" data-i="'+i+'">'+(c.t==='p'?'Аренда с домами':'Подробнее')+' ›</button>';
 if(view){const can=ow&&myTurn()&&ow.id!==p.id&&!ow.out&&(S.phase==='roll'||S.phase==='end')&&!(S.debts&&S.debts.length)&&tradesLeft();
  h='<button type="button" class="mc-cl" data-act="back" aria-label="Закрыть">×</button>'+h+(can?'<div class="mc-b"><button class="gold" data-act="trade" data-pl="'+ow.id+'">Предложить сделку</button></div>':'')}
 return{gc:c.g&&G[c.g]?G[c.g].c:'var(--gold)',h}}

/* что показывать в середине поля: кубики, пока бросают и идут, иначе карточка клетки */
function centre(){if(!S||!PT.matches)return;const b=$('board');if(!b)return;
 const view=UI.mobSel!==null&&UI.mobSel!==undefined&&UI.mobSel!==cur().pos,dice=!view&&(cam.on||UI.rolling||fxBusy()||S.phase==='roll'||!!S.over||!!b.querySelector('#ccard>.mc-roll'));/* .mc-roll без броска бывает, когда ход пропущен: карточки ещё нет, остаются кубики */
 b.classList.toggle('mc-dice',dice);b.classList.toggle('mc-wait',dice&&S.phase!=='roll'||UI.rolling);if(!cam.on&&Object.keys(FX.run).length)camGo()}
if(typeof document!=='undefined')setInterval(centre,120);

/* камера: пока фишка идёт, поле приближается и едет за ней, потом возвращается целиком. Меняется только transform, расчёты поля идут в своих координатах */
const ZOOM=1.9,HOLD=600;
const cam={on:false,z:1,x:0,y:0,fx:0,fy:0,t:0,end:0,cap:-1};
export function camReset(){if(!cam.on&&cam.z===1)return;cam.on=false;cam.z=1;const b=$('board');if(b){b.style.transform='';b.style.willChange='';b.classList.remove('cam')}const c=$('camcap');if(c)c.hidden=true}
function camCap(b){/* крупная подпись клетки, над которой сейчас фишка */
 let e=$('camcap');if(!e){e=document.createElement('div');e.id='camcap';e.setAttribute('aria-hidden','true');document.body.appendChild(e)}
 let best=0,d=1e9;for(const c of cells){const q=$('c'+c.i),v=Math.hypot(q.offsetLeft+q.offsetWidth/2-cam.fx,q.offsetTop+q.offsetHeight/2-cam.fy);if(v<d){d=v;best=c.i}}
 if(cam.cap!==best){cam.cap=best;const c=cells[best],o=S.own[best];e.style.setProperty('--gc',c.g&&G[c.g]?G[c.g].c:'#e2c27a');e.innerHTML='<b>'+esc(cellName(best))+'</b>'+(c.g?'<span>'+(o?(o.m?'в залоге':'аренда '+fmt(rentOfSafe(best))):fmt(buyCost(best)))+'</span>':'')}
 e.style.top=Math.round(cam.fy>b.offsetHeight/2?b.offsetTop+12:b.offsetTop+b.offsetHeight-60)+'px';e.hidden=false}
function camGo(){if(!PT.matches||animMode('move')==='o'||document.body.dataset.tab!=='field')return;const b=$('board');if(!b||!b.offsetWidth)return;
 Object.assign(cam,{on:true,t:performance.now(),end:0,cap:-1});b.classList.add('cam');b.style.willChange='transform';b.style.transformOrigin='0 0';
 const step=now=>{if(!cam.on)return;const b=$('board');if(!S||!b||!b.offsetWidth||!PT.matches)return camReset();
  const dt=Math.min(50,now-cam.t);cam.t=now;const id=Object.keys(FX.run)[0],W=b.offsetWidth,H=b.offsetHeight;
  if(id!==undefined&&FX.el[id]){cam.end=0;const e=FX.el[id],m=new DOMMatrix(getComputedStyle(e).transform);const px=m.e+e.offsetWidth/2,py=m.f+e.offsetHeight/2,k=cam.z<1.02?1:1-Math.exp(-dt/90);cam.fx+=(px-cam.fx)*k;cam.fy+=(py-cam.fy)*k;camCap(b)}
  else if(!cam.end)cam.end=now+HOLD;
  const back=cam.end&&now>cam.end,to=back?1:ZOOM;cam.z+=(to-cam.z)*(1-Math.exp(-dt/(back?110:150)));
  if(back){$('camcap').hidden=true;if(cam.z<1.012)return camReset()}
  const cl=(v,L)=>Math.max(L-cam.z*L,Math.min(0,v));cam.x=cl(W/2-cam.z*cam.fx,W);cam.y=cl(H/2-cam.z*cam.fy,H);
  b.style.transform='translate('+cam.x.toFixed(1)+'px,'+cam.y.toFixed(1)+'px) scale('+cam.z.toFixed(3)+')';requestAnimationFrame(step)};
 requestAnimationFrame(step)}

/* одна строка под «Ваш ход»: что происходит и что можно сделать */
export function turnSub(p){if(p.bot||!myTurn())return'';const nm=i=>clean(cells[i].n);
 if(S.phase==='buy')return buyCost(S.offer)>p.cash?'Не хватает '+fmt(buyCost(S.offer)-p.cash)+'. Можно заложить свои компании':nm(S.offer)+': '+fmt(buyCost(S.offer))+'. Что будете делать?';
 if(S.phase==='roll')return p.jail?'Вы на проверке. Выбросьте дубль или заплатите':'Один кубик точнее, два дальше';
 if(S.phase==='take')return nm(S.offer)+', хозяин '+S.ps[S.own[S.offer].o].name;
 if(S.phase==='tele')return'Выберите клетку для перелёта';if(S.phase==='audit')return'На кого донести? Штраф 15% наличных';
 if(S.phase==='end')return canAny(p)?'Можно построить дом или передать ход':'Дела сделаны, передайте ход';return''}
const canAny=p=>OWN.some(i=>canBuild(p,i));
export const buildBtn=p=>S.phase==='end'&&!p.bot&&myTurn()&&canAny(p)?'<button class="alt" data-gotab="firms">Построить</button>':'';

/* лента на чужом ходу: две последние записи журнала на месте кнопок */
export function feedHtml(){const me=viewer(),L=S.log.filter(t=>!/^Ходит | на клетке .* Купить за /.test(t)).slice(0,2);
 return L.length?'<div class="evs" aria-live="polite">'+L.map(t=>'<div'+(me&&t.includes(me.name)?' class="hit"':'')+'>'+esc(t)+'</div>').join('')+'</div>':''}

/* точка на вкладке «Компании»: есть что построить или не хватает денег на покупку */
export function tabMarks(p){const t=document.querySelector('#mnav [data-tab=firms]');if(!t)return;
 const build=myTurn()&&(S.phase==='roll'||S.phase==='end')&&OWN.some(i=>canBuild(p,i)),lack=myTurn()&&S.phase==='buy'&&buyCost(S.offer)>p.cash;
 t.classList.toggle('mk',build||lack)}

export function goTab(k){const b=document.querySelector('#mnav [data-tab="'+k+'"]');if(b)b.click()}
if(typeof document!=='undefined'){
 document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-gotab]');if(b)goTab(b.dataset.gotab)});
 const lb=$('logBtn');if(lb)lb.onclick=e=>{e.stopPropagation();if(S)hooks.logWindow(0)};
 const rb=$('rulBtn');if(rb)rb.onclick=e=>{e.stopPropagation();$('rulesBtn').click()};
 /* телефон повернули или окно растянули: вкладки «Меню» там нет */
 PT.addEventListener('change',()=>{if(!PT.matches&&document.body.dataset.tab==='menu')goTab('field')});
}

/* установка на экран телефона: Android и Chrome дают своё окно, на iPhone показываем, где нажать. На площадках и в уже установленной игре кнопки нет */
let ask=null;
export function installInit(){const b=$('instBtn');if(!b||PLATFORM)return;
 const alone=matchMedia('(display-mode:standalone)').matches||navigator.standalone===true;if(alone)return;
 const ios=/iPhone|iPad|iPod/.test(navigator.userAgent);
 addEventListener('beforeinstallprompt',e=>{if(!PT.matches&&!matchMedia('(pointer:coarse)').matches)return;e.preventDefault();ask=e;b.hidden=false});
 addEventListener('appinstalled',()=>{b.hidden=true;ask=null});
 if(ios)b.hidden=false;
 b.onclick=async()=>{if(ask){const a=ask;ask=null;a.prompt();try{const r=await a.userChoice;b.hidden=true}catch(e){}return}
  $('pickov').innerHTML='<div class="dlg" role="dialog"><h2>Игра на экране телефона</h2><ol class="ihow"><li>Откройте игру в Safari и нажмите «Поделиться» (квадрат со стрелкой вверх).</li><li>Выберите «На экран Домой».</li><li>Нажмите «Добавить».</li></ol><p class="hint">Игра откроется на весь экран, без строки браузера.</p><button type="button" class="gold" data-x="1" style="width:100%;margin-top:10px">Понятно</button></div>';
  $('pickov').onclick=e=>{if(e.target.id==='pickov'||e.target.closest('[data-x]'))$('pickov').hidden=true};$('pickov').hidden=false}}

/* главный экран: на виду четыре способа начать партию, остальное в меню. На телефоне длина партии и кризисы стоят рядом с игроками за столом */
function homePlace(){const on=PT.matches,hm=$('hmore');if(!$('homov'))return;
 if(hm)on?$('hrules').before(hm):$('hmsl').after(hm);
 const q=$('netQuick'),g=$('go');if(q)q.innerHTML=on?'Играть<small>по сети, с людьми и ботами</small>':'Играть по сети';if(g)g.textContent='Против ботов'}
export function homeInit(){homePlace();PT.addEventListener('change',homePlace);const ov=$('homov');if(!ov)return;
 ov.addEventListener('click',e=>{if(e.target===ov||e.target.closest('button,a'))ov.hidden=true});
 $('homeMenu').onclick=()=>{ov.hidden=false};
 $('hnav').onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.h;if(k==='fame')$('fameBtn').click();else if(k==='ban'){const x=$('hbnAll');if(x)x.click()}else if(k==='menu')ov.hidden=false}}
