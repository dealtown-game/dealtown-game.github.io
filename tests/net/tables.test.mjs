// Столы: кого и когда пускаем на место бота, запись места. Без браузера. node tests/net/tables.test.mjs
import assert from 'node:assert/strict';
import {sitOpen,sitSeats,sitAllowed,sitCalm,sitWrite,tableInfo} from '../../src/net/tables.js';
let n=0;const t=(name,f)=>{f();n++;console.log('ОК',name)};
const P=(id,name,bot,o)=>({id,name,bot,out:false,cash:900+id,sh:{},...o});
const game=o=>({over:false,round:2,limit:12,turn:0,phase:'roll',ps:[P(0,'Вед',false),P(1,'Рейнард',true),P(2,'Эдгар',true),P(3,'Банкрот',true,{out:true})],own:{5:{o:1,br:0}},...o});
const seats=o=>({list:[{name:'Вед',uid:'H',pid:0},null,null,null],rounds:12,bots:true,map:[0,1,2,3],...o});
t('первая половина партии, Блиц до 3-го круга, «До банкротства» до 10-го, оконченная закрыта',()=>{
 assert.deepEqual([[6,12],[7,12],[3,6],[4,6],[9,18],[10,18],[10,0],[11,0]].map(([round,limit])=>sitOpen(game({round,limit}))),[true,false,true,false,true,false,true,false]);
 assert.equal(sitOpen(game({over:true})),false);assert.equal(sitOpen(null),false)});
t('открыты места живых ботов; место ведущего, которого заменил бот, не отдаём',()=>{
 assert.deepEqual(sitSeats(game(),seats(),'H'),[1,2]);
 const S=game();S.ps[0].bot=true;const s=seats();s.list[0].rep=true;assert.deepEqual(sitSeats(S,s,'H'),[1,2]);assert.deepEqual(sitSeats(S,s,'NEW'),[0,1,2])});
t('нельзя: за человека, за банкрота, без uid, с занятым местом, с неверным номером',()=>{
 const S=game(),s=seats();for(const [pid,uid] of [[0,'G'],[3,'G'],[1,''],[1,'H'],[9,'G'],['1x','G'],[undefined,'G']])assert.equal(sitAllowed(S,s,'H',pid,uid),false,String(pid));assert.equal(sitAllowed(S,s,'H',1,'G'),true)});
t('ждём: ход этого бота, торги, предложение, долг',()=>{
 assert.equal(sitCalm(game(),1),true);for(const o of [{turn:1},{phase:'auction'},{phase:'offer'},{debts:[0]}])assert.equal(sitCalm(game(o),1),false)});
t('посадка: деньги и компании остаются, имя новое и без повтора, место записано',()=>{
 const S=game(),s=seats();sitWrite(S,s,1,'G',{name:'вед',avatar:3,total:5});
 assert.equal(S.ps[1].bot,false);assert.equal(S.ps[1].name,'вед 2');assert.equal(S.ps[1].cash,901);assert.equal(S.own[5].o,1);assert.deepEqual([s.list[1].uid,s.list[1].pid],['G',1]);
 assert.deepEqual(sitSeats(S,s,'H'),[2])});
t('свой заменённый возвращается и во второй половине, чужой нет; имя и место прежние',()=>{
 const S=game({round:11}),s=seats();s.list[1]={name:'Гость',uid:'G',pid:1,rep:true};S.ps[1].name='Гость';
 assert.equal(sitAllowed(S,s,'H',1,'G'),true);assert.equal(sitAllowed(S,s,'H',1,'X'),false);sitWrite(S,s,1,'G',{});assert.equal(S.ps[1].name,'Гость');assert.equal('rep' in s.list[1],false)});
t('ушедший садится на другое место: старая запись не остаётся',()=>{
 const S=game(),s=seats();s.list[1]={name:'Гость',uid:'G',pid:1,rep:true};sitWrite(S,s,2,'G',{name:'Гость'});assert.equal(s.list.filter(x=>x&&x.uid==='G').length,1);assert.equal(s.list[2].pid,2)});
t('стол новичков: второй из ботов сверх списка, список дополнен, всего мест столько же',()=>{
 const S=game(),s=seats({list:[{name:'Вед',uid:'H',pid:0},null],extra:2});sitWrite(S,s,2,'G',{name:'Г'});assert.equal(s.list.length+s.extra,4);assert.equal(s.list[2].uid,'G')});
t('запись для списка: до старта и в партии',()=>{
 assert.deepEqual(tableInfo(null,seats({rounds:-1}),'H'),{o:3,b:0,r:0,l:0,z:true});
 assert.deepEqual(tableInfo(game(),seats(),'H'),{o:2,b:2,r:2,l:12,z:false})});
console.log('tables: '+n+' проверок пройдено');
