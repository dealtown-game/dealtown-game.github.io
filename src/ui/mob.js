/* Телефон вертикально (28.12): карточка клетки внутри поля, нижние вкладки, лента событий на чужом ходу, установка на экран телефона.
   Только вид: правила, цены и ходы здесь не меняются. Стили: src/styles/mobile.css. */
import {S,NET,UI} from '../state/store.js';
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
import {fxBusy} from './fx.js';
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
   +'<p>Аренда<b>'+(o&&o.m?'в залоге':c.t==='ut'?'от кубиков':fmt(rent))+'</b></p></div><div class="mc-p">'+bldCard(i)+'</div></div>'
   +'<div class="mc-s"><span>'+grp.map((_,k)=>'<i'+(k<n?' class="on" style="background:'+who.col+'"':'')+'></i>').join('')+'</span>'+n+' из '+grp.length+' в отрасли</div>'}
 else{const l=CORNER[c.t]?[CORNER[c.t].n,CORNER[c.t].r]:{news:['Новости','Событие рынка: цены компаний меняются.'],case:['Случай','Деньги, штраф или новый приём.'],tax:[clean(c.n),'Платёж в казну: '+fmt(c.amt||0)]}[c.t]||[clean(c.n),''];
  h='<div class="mc-t">'+esc(l[0])+'</div><p class="mc-x">'+esc(l[1])+'</p>'}
 const bt=[];
 if(view){const can=ow&&myTurn()&&ow.id!==p.id&&!ow.out&&(S.phase==='roll'||S.phase==='end')&&!(S.debts&&S.debts.length);
  if(can)bt.push('<button class="gold" data-act="trade" data-pl="'+ow.id+'" '+(tradesLeft()?'':'disabled')+'>Сделка</button>');
  bt.push('<button class="alt" data-act="back">Закрыть</button>')}
 if(c.g)bt.push('<button class="alt" data-act="more" data-i="'+i+'">Подробнее</button>');
 return{gc:c.g&&G[c.g]?G[c.g].c:'var(--gold)',h:h+(bt.length?'<div class="mc-b">'+bt.join('')+'</div>':'')}}

/* что показывать в середине поля: кубики, пока бросают и идут, иначе карточка клетки */
function centre(){if(!S||!PT.matches)return;const b=$('board');if(!b)return;
 const view=UI.mobSel!==null&&UI.mobSel!==undefined&&UI.mobSel!==cur().pos,dice=!view&&(UI.rolling||fxBusy()||S.phase==='roll'||!!S.over);
 b.classList.toggle('mc-dice',dice);b.classList.toggle('mc-wait',dice&&S.phase!=='roll'||UI.rolling)}
if(typeof document!=='undefined')setInterval(centre,120);

/* лента на чужом ходу: две последние записи журнала на месте кнопок */
export function feedHtml(){const me=viewer(),L=S.log.filter(t=>!/^Ходит /.test(t)).slice(0,2);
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
 addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;b.hidden=false});
 addEventListener('appinstalled',()=>{b.hidden=true;ask=null});
 if(ios)b.hidden=false;
 b.onclick=async()=>{if(ask){const a=ask;ask=null;a.prompt();try{const r=await a.userChoice;b.hidden=r.outcome==='accepted'||!ios}catch(e){}return}
  $('pickov').innerHTML='<div class="dlg" role="dialog"><h2>Игра на экране телефона</h2><ol class="ihow"><li>Откройте игру в Safari и нажмите «Поделиться» (квадрат со стрелкой вверх).</li><li>Выберите «На экран Домой».</li><li>Нажмите «Добавить».</li></ol><p class="hint">Игра откроется на весь экран, без строки браузера.</p><button type="button" class="gold" data-x="1" style="width:100%;margin-top:10px">Понятно</button></div>';
  $('pickov').onclick=e=>{if(e.target.id==='pickov'||e.target.closest('[data-x]'))$('pickov').hidden=true};$('pickov').hidden=false}}
