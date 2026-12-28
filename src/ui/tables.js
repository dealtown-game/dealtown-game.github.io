/* Экран «Посмотреть столы»: список идущих и ждущих партий, выбор бота, вместо которого сесть. Правила посадки: net/tables.js, сама посадка: netui.js. */
import {$,esc} from './dom.js';
import {PLATFORM} from '../data/flags.js';
import {fmt,worthIn} from '../rules/math.js';
import {facePic,avatarNo,isFace} from './cosmetics.js';
import {netTransport} from '../net/transport.js';
import {sitSeats} from '../net/tables.js';
import {platBeforeGame} from './platform.js';
import {NET} from '../state/store.js';
import {netOpen,netName,netSavedName,netError,netFail,netTryJoin,netSit,netOwnTable,netQuickScreen,NET_OFF} from './netui.js';
const EVERY=5000;
let timer=null,turn=0;
export function tablesStop(){clearInterval(timer);timer=null;turn++}
const nameField=()=>`<label class="nl">Ваше имя<input id="netName" maxlength="18" placeholder="Игрок" value="${esc(netSavedName())}"></label>`;
const myName=()=>netName()||'Игрок';
const plural=(n,a,b,c)=>n%10===1&&n%100!==11?a:n%10>1&&n%10<5&&(n%100<10||n%100>20)?b:c;
const and=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' и '+a[a.length-1];
const botsTxt=n=>n+' '+plural(n,'бот','бота','ботов');
/* строка стола: кто играет, какой круг, сколько мест можно занять */
export function tableRow(r){const men=r.men.map(m=>m.n),who=and([...(men.length?men:[(r.humans|0)+' '+plural(r.humans|0,'игрок','игрока','игроков')]),...(r.bots?[botsTxt(r.bots)]:[])]);
 const at=r.started?'Круг '+r.round+(r.rounds?' из '+r.rounds:', до банкротства'):r.seconds_left>0?'Старт через '+r.seconds_left+' с':'Ещё не начали';
 return'<div class="tb"><span class="tbf">'+r.men.slice(0,4).map(m=>isFace(m.a)?facePic(m.a):'').join('')+'</span><span class="tbt"><b>'+esc(who)+'</b><small>'+(r.blitz?'<i class="bz">Блиц</i> ':'')+at+(r.open_seats>0?' · '+r.open_seats+' '+plural(r.open_seats|0,'место','места','мест'):'')+'</small></span>'+(r.open_seats>0?'<button type="button" class="gold" data-room="'+esc(r.code)+'" data-live="'+(r.started?1:0)+'" aria-label="Сесть за стол: '+esc(who)+'">Сесть</button>':'<span class="tbx">'+(r.bots?'Подсесть уже нельзя':'Мест нет')+'</span>')+'</div>'}
async function draw(){const my=turn;let rows=null,off=false;
 try{const t=netTransport();if(PLATFORM)await t.uid();rows=await t.listTables();const n=await t.onlinePlayers();if(n!==null)NET.hum=true}catch(e){off=true}
 const box=$('tables');if(my!==turn||!box)return;
 if(off||rows===null){if($('onl'))$('onl').hidden=true;box.innerHTML='<p class="hint">'+NET_OFF+'. Попробуйте чуть позже.</p>';return}
 const html=rows.length?rows.map(tableRow).join('')+(rows.some(r=>r.open_seats>0)?'':'<p class="hint tbh">Подсесть вместо бота можно в первой половине партии. Откройте свой стол, и люди смогут сесть к вам.</p>'):'<div class="tb0"><b>Сейчас никто не играет</b><p class="hint">Откройте свой стол: партия с ботами начнётся сразу, а люди смогут подсесть вместо них.</p></div>';
 /* перерисовка только при изменениях: список не дёргается под пальцем */
 if(box.dataset.h===html)return;box.dataset.h=html;box.innerHTML=html;
 box.querySelectorAll('[data-room]').forEach(b=>b.onclick=()=>pickTable(b.dataset.room,b))}
export function tablesOpen(msg){tablesStop();
 netOpen(`<h2>Столы</h2>${nameField()}<p class="hint" id="netErr"></p><div id="tables" aria-live="polite"><p class="hint">Ищем столы…</p></div>
 <button class="alt" id="tablesOwn">Открыть свой стол</button><button class="alt" id="netBack">Назад</button>`);
 if(msg)netError(msg);
 $('netBack').onclick=()=>{tablesStop();$('netov').hidden=true};
 $('tablesOwn').onclick=()=>{const n=myName();tablesStop();platBeforeGame(()=>netOwnTable(n))};
 draw();timer=setInterval(draw,EVERY)}
async function pickTable(code,btn){const name=myName();btn.disabled=true;netError('');const my=turn;
 try{const room=await netTransport().get(code);if(my!==turn)return;
  if(room&&room.seats&&room.state)return tableSeats(room,code);
  if(room&&room.seats){tablesStop();netQuickScreen('Садимся за стол…');const mine=turn;if(await netTryJoin(code,name)||mine!==turn)return}
  tablesOpen('За этот стол уже не сесть. Выберите другой.')}
 catch(e){if(my===turn){btn.disabled=false;netError(netFail(e))}}}
/* компании бота по снимку: имя с учётом смены состава, залог помечен */
const firms=(st,pid)=>Object.entries(st.own).filter(([,o])=>o.o===pid).map(([i,o])=>String((st.rot&&st.rot[i]?st.rot[i].n:st.cells[i][0])||'').replace(/\u00ad/g,'')+(o.m?' (в залоге)':''));
/* выбор места: что достанется вместе с ним */
export function tableSeats(room,code){tablesStop();const st=room.state,pids=sitSeats(st,room.seats,room.host_uid);
 if(!pids.length)return tablesOpen('За этот стол уже не сесть: партия перешла во вторую половину или места заняли.');
 const order=st.ps.filter(p=>!p.out).sort((a,b)=>worthIn(st,b)-worthIn(st,a)),men=st.ps.filter(p=>!p.bot&&!p.out).map(p=>p.name);
 netOpen(`<h2>Вместо кого сесть?</h2><p class="hint">${men.length?'За столом '+esc(and(men))+'. ':''}Круг ${st.round}${st.limit?' из '+st.limit:''}. Вам достанется всё, что есть у бота: деньги, компании и место на поле.</p>${nameField()}<p class="hint" id="netErr"></p>
 <div id="tables">${pids.map(id=>{const p=st.ps[id],f=firms(st,id);return'<div class="tb"><span class="tbf">'+facePic(avatarNo(p))+'</span><span class="tbt"><b>'+esc(p.name)+'</b><small>Наличные '+fmt(p.cash)+' · капитал '+fmt(worthIn(st,p))+', '+(order.indexOf(p)+1)+'-е место</small><small>'+(f.length?esc(f.slice(0,5).join(', '))+(f.length>5?' и ещё '+(f.length-5):''):'Компаний пока нет')+'</small></span><button type="button" class="gold" data-pid="'+id+'" aria-label="Сесть вместо игрока '+esc(p.name)+'">Сесть</button></div>'}).join('')}</div>
 <button class="alt" id="netBack">К списку столов</button>`);
 $('netBack').onclick=()=>tablesOpen();
 $('netbody').querySelectorAll('[data-pid]').forEach(b=>b.onclick=()=>{const n=myName();$('netbody').querySelectorAll('[data-pid]').forEach(x=>x.disabled=true);platBeforeGame(()=>netSit(room,code,+b.dataset.pid,n).catch(e=>tablesOpen(netFail(e))))})}
