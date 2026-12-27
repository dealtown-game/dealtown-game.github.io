/* Столы, к которым можно подсесть: сколько мест открыто, когда ещё пускаем, посадка на место бота. Без DOM и сети: проверяется в Node.
   Решает ведущий. Севший получает место бота целиком: деньги, компании, акции, приёмы, клетку. */
/* пускаем в первой половине партии (Блиц: первые три круга), «До банкротства» до 10-го круга: иначе можно сесть за богатого бота в конце и забрать победу */
export const SIT_ROUND_FREE=10;
export const sitOpen=S=>!!S&&!S.over&&S.round<=(S.limit?Math.ceil(S.limit/2):SIT_ROUND_FREE);
const entry=(L,pid)=>L.find(x=>x&&x.pid===pid);
/* номера ботов, вместо которых можно сесть. Место ведущего, за которого временно играет бот, не отдаём: партию считает его устройство */
export function sitSeats(S,seats,hostUid){if(!sitOpen(S)||!seats)return[];
 return S.ps.filter(p=>p.bot&&!p.out).filter(p=>{const s=entry(seats.list,p.id);return!s||s.uid!==hostUid}).map(p=>p.id)}
/* краткая запись о столе для списка: её пишет ведущий, читает list_tables (sql/tables.sql). o - открыто мест, b - ботов, r - круг, l - всего кругов, z - Блиц */
export function tableInfo(S,seats,hostUid){const free=seats.list.filter(x=>!x).length;
 return S?{o:sitSeats(S,seats,hostUid).length,b:S.ps.filter(p=>p.bot&&!p.out).length,r:S.round,l:S.limit||0,z:!!S.blitz}
  :{o:free,b:seats.extra||0,r:0,l:Math.max(0,seats.rounds||0),z:seats.rounds===-1}}
/* свой заменённый игрок может вернуться на своё место в любом круге */
export function sitAllowed(S,seats,hostUid,pid,uid){const p=S&&!S.over&&S.ps[pid];if(!uid||!p||!p.bot||p.out)return false;
 if(seats.list.some(x=>x&&x.uid===uid&&x.pid!==undefined&&!x.rep))return false;
 const s=entry(seats.list,pid);return!!s&&s.uid===uid||sitSeats(S,seats,hostUid).includes(pid)}
/* момент посадки: ход не его, нет торгов, предложений, долгов, поэтому незаконченных решений бота не остаётся */
export const sitCalm=(S,pid)=>S.turn!==pid&&S.phase!=='auction'&&S.phase!=='offer'&&!(S.debts&&S.debts.length);
/* запись места: seats.map[pid] - номер места за столом (стол новичков держит двух ботов сверх списка мест, список дополняется) */
export function sitWrite(S,seats,pid,uid,who){const L=seats.list,p=S.ps[pid],back=entry(L,pid);
 if(back&&back.uid===uid){delete back.rep;delete back.gone;p.bot=false;return p}
 L.forEach((x,k)=>{if(x&&x.uid===uid)L[k]=null});
 const at=L.indexOf(back),k=back&&at>=0?at:seats.map&&Number.isInteger(seats.map[pid])?seats.map[pid]:pid;
 while(L.length<=k){L.push(null);if(seats.extra)seats.extra--}
 let name=String(who.name||'').trim().slice(0,18)||'Игрок '+(pid+1);const taken=n=>S.ps.some(q=>q!==p&&q.name.toLowerCase()===n.toLowerCase());
 for(let n=2,base=name.slice(0,16);taken(name);n++)name=base+' '+n;
 p.bot=false;p.name=name;
 L[k]={name,uid,skin:who.skin||'',avatar:who.avatar||0,total:Number.isFinite(who.total)?Math.max(0,Math.min(1e9,who.total)):0,pid};
 return p}
