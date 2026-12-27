/* Реклама Яндекса (РСЯ) на нашем сайте: только ролик за награду и только по кнопке игрока.
   Номера блоков лежат в config.js (YANDEX_ADS.rewarded: desktop и touch). Пока они пустые, файл ничего не включает и кнопки в игре нет.
   Код Яндекса загружается после нажатия на кнопку, поэтому до согласия игрока его cookie не ставятся.
   Игра видит это как window.__bmAds (src/ui/ads.js). В сборку для площадок файл не попадает (vite.config.js). */
(function(){
var c=(window.BM_CONFIG||{}).YANDEX_ADS||{},ids=c.rewarded||{};
var touch=matchMedia('(pointer:coarse)').matches,plat=touch?'touch':'desktop',id=ids[plat];
if(!id)return;
var SRC='https://yandex.ru/ads/system/context.js',LOAD_MS=+window.BM_AD_LOAD_MS||10000,SHOW_MS=+window.BM_AD_SHOW_MS||180000,loading=null;
function load(){
 if(loading)return loading;
 loading=new Promise(function(ok,fail){
  window.yaContextCb=window.yaContextCb||[];
  var t=setTimeout(function(){fail(new Error('timeout'))},LOAD_MS),s=document.createElement('script');
  s.src=SRC;s.async=true;s.onerror=function(){clearTimeout(t);fail(new Error('blocked'))};
  window.yaContextCb.push(function(){clearTimeout(t);ok()});
  document.head.appendChild(s)});
 /* не загрузилось (блокировщик, связь): следующее нажатие пробует заново */
 loading.catch(function(){loading=null});
 return loading}
/* true, только если Яндекс сообщил, что ролик досмотрен */
function rewarded(){return load().then(function(){return new Promise(function(done){
 var t=setTimeout(function(){done(false)},SHOW_MS),end=function(v){clearTimeout(t);done(v)};
 window.Ya.Context.AdvManager.render({blockId:id,type:'rewarded',platform:plat,
  onRewarded:function(yes){end(yes===true)},
  onError:function(e){if(!e||e.type!=='warning')end(false)}})})})}
window.__bmAds={site:true,isAvailable:function(k){return k==='rewarded'},showRewarded:rewarded};
})();
