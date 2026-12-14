'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const panel=$('#panel'),content=$('#content');
const covers=/*ASSETS*/{};
const template='<!doctype html>\n'+document.documentElement.outerHTML;
const config=JSON.parse($('#portfolio-data').textContent);
const key='folio-'+config.version;
const financeUrl='http://113.31.103.136/h5/#/pages/overview/index';
// 旧数据里「理财大师」指向站点根，统一改到 H5 子路径；用户浏览器里的草稿也一并修正
const fixLink=w=>(w&&w.title==='理财大师'&&/^https?:\/\/113\.31\.103\.136\/?$/.test(w.url||''))?{...w,url:financeUrl}:w;
const mergedKey='folio-merged-'+config.version;
let works=config.works.map(fixLink), en=false, rows=false;
try{
  let draft=JSON.parse(localStorage.getItem(key));
  if(!draft)for(const v of ['xiu-04','xiu-03','xiu-02']){
    draft=JSON.parse(localStorage.getItem('folio-'+v)||'null');
    if(Array.isArray(draft))break
  }
  if(Array.isArray(draft)&&draft.every(w=>typeof w.title==='string'&&valid(w.url)&&image(w.cover))){
    works=draft.map(fixLink);
    // 版本升级时把默认数据里新增的作品补进浏览器草稿，每次升级只补一次；用户之后删掉不会再复活
    if(!localStorage.getItem(mergedKey)){
      const have=new Set(works.map(w=>w.url));
      let added=false;
      for(const w of config.works)if(!have.has(w.url)){works.push(fixLink(w));added=true}
      if(added)try{localStorage.setItem(key,JSON.stringify(works))}catch{}
      try{localStorage.setItem(mergedKey,'1')}catch{}
    }
  }
  en=localStorage.getItem('xiu-lang')==='en';
}catch{}
const t=(cn,english)=>en?english:cn;
const escapeText=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const icon=name=>'<svg class="ico" aria-hidden="true"><use href="#'+name+'"/></svg>';
const link=w=>'href="'+escapeText(w.url)+'" target="_blank" rel="noopener noreferrer"';
function valid(url){try{return /^https?:$/.test(new URL(url).protocol)}catch{return false}}
function image(name){return Object.hasOwn(covers,name)?covers[name]:/^data:image\/(webp|jpeg|png);base64,[\w+/=]+$/.test(name)?name:''}
function notify(s){
  let el=panel.open?$('.notice'):$('#toast');
  el.textContent=s;clearTimeout(el.timeout);el.timeout=setTimeout(()=>el.textContent='',3000)
}
const presets=Object.keys(covers).filter(k=>k!=='desk');
const nameFor=(w,i)=>w.title||t('小作品 ','Project ')+(i+1);
function card(w,i,editing=false){
  const tag=editing?'button':'a';
  const attrs=editing?'data-edit="'+i+'"':link(w);
  const note=w.note?'<small>'+escapeText(w.note)+'</small>':'';
  return '<'+tag+' class="item" '+attrs+'><div class="art"><img src="'+image(w.cover)+'" alt=""></div><div class="info"><div><strong>'+escapeText(nameFor(w,i))+'</strong>'+note+'</div>'+icon(editing?'edit':'link')+'</div></'+tag+'>'
}
function render(){
  $('#gallery').className=rows?'rows':'';
  $('#gallery').innerHTML=works.map((w,i)=>card(w,i)).join('')||'<p>'+t('还没有放上新作品。','No projects here yet.')+'</p>';
  for(const [type,active] of [['grid',!rows],['list',rows]]){
    const button=$('[data-go='+type+']');
    button.setAttribute('aria-pressed',active);
    button.setAttribute('aria-label',type==='grid'?t('大图浏览','Grid view'):t('列表浏览','List view'));
  }
  $('.view').hidden=!works.length;
}
function init(){
  document.documentElement.lang=en?'en':'zh-CN';
  document.title=t('秀秀的作品集 · Xiu Chen','Xiu Chen · Selected work');
  const labels={
    work:t('作品','Work'),about:t('关于我','About'),name:t('秀秀','Xiu'),
    heading:t('我的作品','My work'),manage:t('管理作品','Manage work'),back:t('回到顶部','Back to top')};
  $$('[data-i]').forEach(el=>el.textContent=labels[el.dataset.i]);
  $('#language span').textContent=t('EN','中文');
  $('#language').setAttribute('aria-label',t('Switch to English','切换到中文'));
  $('#closeBtn').setAttribute('aria-label',t('关闭','Close'));
  if(config.viewer)$('#manage')?.remove();
  $('#desk').src=covers.desk;
  render();updateTime();showWeather()
}
function manage(){
  const cards=works.map((w,i)=>card(w,i,true)).join('');
  display('<h2 id="panelTitle">'+t('管理作品','Manage work')+'</h2><div class="rows">'+cards+'</div>'+small('add',t('添加作品','Add work'),'plus')+'<div class="row bottom"><p class="note">'+t('改动保存在当前浏览器。导出一份不带编辑按钮的网页，就可以分享了。','Edits stay in this browser. Export a copy without editing controls to share.')+'</p>'+small('export',t('导出网页','Export HTML'),null,true)+'</div>')
}
function about(){
  display('<div class="about"><svg aria-hidden="true"><use href="#flower"/></svg><h2 id="panelTitle">'+t('嗨，我是秀秀。','Hey, I’m Xiu.')+'</h2><p>'+t('谢谢你来串门。桌边那只猫正睡得香，咱们轻点儿。','Thanks for stopping by. Let’s keep it down for the cat sleeping on my desk.')+'</p>'+small('browse',t('逛逛我的作品','See my work'),null,true)+'</div>')
}
function display(html){

  content.innerHTML=html+'<div class="notice" role="status"></div>';
  if(!panel.open)panel.showModal();
  panel.scrollTop=0;
  $('#closeBtn').focus({preventScroll:true})
}
function small(action,label,ico,active=false){
  return '<button type="button" class="smallBtn '+(active?'active':'')+'" data-go="'+action+'">'+(ico?icon(ico):'')+label+'</button>'
}
function save(next){
  try{localStorage.setItem(key,JSON.stringify(next))}catch{notify(t('无法保存，请检查浏览器存储空间。','Could not save. Check browser storage.'));return}
  works=next;render();manage();notify(t('已保存在此浏览器','Saved in this browser'))
}
function editor(index){
  let w=works[index],cover=w?.cover||presets[works.length%presets.length];
  let choices=presets.slice();if(!choices.includes(cover))choices.push(cover);
  display('<h2 id="panelTitle">'+(w?t('编辑作品','Edit project'):t('添加作品','Add project'))+'</h2><form><label>'+t('作品链接','Project URL')+'<input type="url" name="url" required value="'+escapeText(w?.url||'')+'" placeholder="https://example.com" maxlength="2048"></label><label>'+t('标题（选填）','Title (optional)')+'<input name="title" maxlength="36" placeholder="'+t('留空时显示「小作品」和序号','Defaults to a numbered project')+'" value="'+escapeText(w?.title||'')+'"></label><label>'+t('一句话介绍（选填）','Short description (optional)')+'<input name="note" maxlength="80" value="'+escapeText(w?.note||'')+'" placeholder="'+t('这个作品是做什么的？','What does it do?')+'"></label><div class="fieldLine"><span>'+t('封面','Cover')+'</span><label class="smallBtn upload">'+t('上传图片','Upload image')+'<input type="file" accept="image/png,image/jpeg,image/webp"></label></div><div class="covers"></div><div class="row bottom"><div>'+(w?'<button type="button" class="danger">'+t('删除作品','Delete')+'</button>':'')+'</div><div class="rowTools">'+small('manage',t('取消','Cancel'))+'<button class="smallBtn active" type="submit">'+t('保存','Save')+'</button></div></div></form>','edit');
  function paint(){
    $('.covers').innerHTML=choices.map((c,i)=>'<button class="thumb" type="button" data-choice="'+i+'" aria-label="'+t('封面 ','Cover ')+(i+1)+'" aria-pressed="'+(c===cover)+'"><img alt="" src="'+image(c)+'"></button>').join('')
  }
  paint();
  $('.covers').onclick=e=>{let b=e.target.closest('button');if(b){cover=choices[b.dataset.choice];paint();$('.covers [aria-pressed=true]').focus()}};
  $('input[type=file]').onchange=async e=>{
    let f=e.target.files[0];if(!f)return;
    let submit=$('form [type=submit]');submit.disabled=true;
    try{
      if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>20000000)throw Error();
      const bitmap=await createImageBitmap(f),canvas=document.createElement('canvas');
      const ratio=Math.min(1,1800/Math.max(bitmap.width,bitmap.height));
      canvas.width=Math.max(1,bitmap.width*ratio);canvas.height=Math.max(1,bitmap.height*ratio);
      canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
      if(!submit.isConnected)return;
      cover=canvas.toDataURL('image/webp',.86);choices=[...presets,cover];paint()
    }catch{notify(t('请选择 20 MB 以内的 JPG、PNG 或 WebP 图片。','Choose a JPG, PNG or WebP under 20 MB.'))}finally{submit.disabled=false}
  };
  if(w)$('.danger').onclick=function(){
    if(this.dataset.confirm){save(works.filter((_,i)=>i!==index));return}
    this.dataset.confirm='yes';this.textContent=t('确认删除','Confirm delete')
  };
  $('form').onsubmit=e=>{
    e.preventDefault();const fd=new FormData(e.target),url=fd.get('url').trim();
    if(!valid(url))return notify(t('请输入 http 或 https 链接。','Enter an HTTP or HTTPS link.'));
    const title=fd.get('title').trim();
    const next=works.slice();next[index]={url,title,cover,note:fd.get('note').trim()};save(next)
  }
}
function exportPage(){
  let data=JSON.stringify({version:Date.now(),works,viewer:true}).replace(/</g,'\\u003c');
  const html=template.replace(/(<script type="application\/json" id="portfolio-data">)[\s\S]*?(<\/script>)/,(_,start,end)=>start+data+end);
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));
  a.download='Xiu-Showcase.html';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
const go={browse:()=>{panel.close();$('#works').scrollIntoView()},about,grid:()=>{rows=false;render()},list:()=>{rows=true;render()},manage,add:()=>editor(works.length),export:exportPage};
document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b)return;
  if(b.dataset.go)go[b.dataset.go]();
  if(b.dataset.edit)editor(+b.dataset.edit)
});
$('#closeBtn').onclick=()=>panel.close();
panel.onclick=e=>{if(e.target===panel)panel.close()};
$('#language').onclick=()=>{en=!en;try{localStorage.setItem('xiu-lang',en?'en':'zh')}catch{}init()};
const slots=[
  {until:5,cn:'嗨',en:'Hi',lines:[
    ['还没睡呀？','Still up?'],
    ['夜里安静，适合慢慢逛。','Quiet hours — good for a slow look around.'],
    ['这么晚还醒着，先给自己倒杯温水吧。','Awake this late? Get yourself some warm water.']
  ]},
  {until:9,cn:'早上好',en:'Good morning',lines:[
    ['今天早餐吃了什么？','What’s for breakfast today?'],
    ['早呀，今天想先做哪件事？','Morning. What’s first on your list?'],
    ['新的一天，慢慢开头就好。','A new day — ease into it.']
  ]},
  {until:11,cn:'上午好',en:'Good morning',lines:[
    ['今天开头还顺利吗？','How’s your morning going?'],
    ['这会儿脑子最清楚，适合做点正经事。','Sharpest hours of the day — good for real work.'],
    ['上午光线好，坐下来看会儿吧。','Nice light this morning. Stay a while.']
  ]},
  {until:14,cn:'中午好',en:'Good afternoon',lines:[
    ['午饭吃了吗？','Have you had lunch yet?'],
    ['中午了，先歇一会儿再看。','It’s noon — rest a little first.'],
    ['吃饱了再逛，作品跑不掉。','Have lunch first; the work isn’t going anywhere.']
  ]},
  {until:18,cn:'下午好',en:'Good afternoon',lines:[
    ['今天过得怎么样？','How’s your afternoon going?'],
    ['下午容易犯困，起来走两步吧。','Afternoon slump? Stand up and stretch.'],
    ['一天过了一半，剩下的慢慢来。','Halfway through the day — no rush on the rest.']
  ]},
  {until:22,cn:'晚上好',en:'Good evening',lines:[
    ['今天有什么开心的事吗？','What made you smile today?'],
    ['忙完了就早点歇着。','Once you’re done, call it a day.'],
    ['晚上好，灯可以调暗一点。','Evening — dim the lights a little.']
  ]},
  {until:24,cn:'嗨',en:'Hi',lines:[
    ['这么晚还没睡呀？','Having a late night?'],
    ['夜猫子模式又打开了。','Night-owl mode again, I see.'],
    ['很晚了，看完这一页就去睡吧。','It’s late — one page, then sleep.']
  ]}
];
const mood=c=>{
  if(!c)return null;
  const {code,temp,pop}=c;
  if(code>=95)return['外面在打雷，别站在窗边。','Thunder out there — stay clear of the windows.'];
  if(code>=51&&code<=67)return['外面在下雨，出门记得带伞。','Raining outside — grab an umbrella.'];
  if((code>=71&&code<=77)||code===85||code===86)return['下雪了，路上慢一点。','Snowing — take the roads slow.'];
  if(Number.isFinite(pop)&&pop>=60)return['今天多半有雨，带把伞更稳妥。','Rain is likely today — bring an umbrella.'];
  if(code<=2&&temp>=26)return['今天太阳很好，晒晒被子吧。','Good sun today — air out the blankets.'];
  if(code<=2&&temp<=8)return['天晴但冷，晒晒太阳挺舒服。','Clear but cold — the sun still helps.'];
  if(temp>=32)return['今天很热，多喝水。','Hot one today — keep drinking water.'];
  if(temp<=4)return['今天挺冷，多穿一件。','Cold today — wear an extra layer.'];
  return null
};
const seed=now=>now.getFullYear()*1000+Math.floor((now-new Date(now.getFullYear(),0,0))/864e5);
function renderWelcome(now=new Date()){
  const h=now.getHours(),slot=slots.find(s=>h<s.until)||slots[0];
  const line=slot.lines[seed(now)%slot.lines.length],tip=mood(wx?.current);
  const parts=[t(line[0],line[1])];
  if(tip)parts.push(t(tip[0],tip[1]));
  $('#welcome').replaceChildren(...parts.map(text=>{const s=document.createElement('span');s.textContent=text;return s}));
  $('[data-i=greeting]').textContent=t(slot.cn+'，我是',slot.en+', I’m ');
  $('#localTime').dateTime=now.toISOString();
  $('#day').textContent=en?
    new Intl.DateTimeFormat('en-US',{weekday:'short',month:'short',day:'numeric'}).format(now):
    new Intl.DateTimeFormat('zh-CN',{month:'long',day:'numeric'}).format(now)+' '+new Intl.DateTimeFormat('zh-CN',{weekday:'short'}).format(now);
  $('#hour').textContent=[h,now.getMinutes()].map(n=>String(n).padStart(2,'0')).join(':')
}
function updateTime(now){renderWelcome(now);showWeather()}
const cityKey='xiu-weather-city',wxKey='xiu-weather-wx',guessKey='xiu-weather-guess',offKey='xiu-weather-off',freshFor=15*60*1000;
// 网络出口定位只缓存 2 小时：开关代理后会很快纠正，不会长期停在旧城市
const guessFor=2*3600*1000;
const autoLocate=true;
// 设备时区在北京时间、网络出口却在境外，基本就是代理/VPN 在起作用，这时不采信 IP 城市
const homeTz=/^Asia\/(Shanghai|Chongqing|Urumqi|Harbin|Kashgar)$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone||'');
const flag=k=>{try{return !!localStorage.getItem(k)}catch{return false}};
let city=null,wx=null,loading=false,locating=false,offshore=null,requestId=0,lastAttempt=0;
const isCity=c=>c&&typeof c.name==='string'&&Number.isFinite(c.lat)&&Number.isFinite(c.lon)&&Math.abs(c.lat)<=90&&Math.abs(c.lon)<=180;
const cityLabel=c=>en?(c?.en||c?.name||''):(c?.name||'');
const isWx=w=>w&&Number.isFinite(w.at)&&Number.isFinite(w.current?.temp)&&Number.isInteger(w.current?.code);
try{const saved=JSON.parse(localStorage.getItem(cityKey));if(isCity(saved))city=saved}catch{}
try{
  const saved=JSON.parse(localStorage.getItem(wxKey));
  if(saved&&isCity(saved.city)&&isWx(saved.wx)&&Date.now()-saved.wx.at<freshFor){city=saved.city;wx=saved.wx;lastAttempt=saved.wx.at}
  else if(saved)localStorage.removeItem(wxKey)
}catch{}
loading=!!city&&!wx;
locating=autoLocate&&!city&&!flag(offKey);
function sky(code){
  if(code===0)return t('晴','Clear');
  if(code<=2)return t('多云','Partly cloudy');
  if(code===3)return t('阴','Cloudy');
  if(code<=48)return t('雾','Fog');
  if(code<=57)return t('小雨','Drizzle');
  if(code<=67)return t('雨','Rain');
  if(code<=77||code===85||code===86)return t('雪','Snow');
  if(code<=82)return t('阵雨','Showers');
  return t('雷雨','Thunderstorms')
}
const degrees=n=>Math.round(n)+'°C';
function showWeather(){
  const label=locating?t('定位天气…','Locating…'):!city?(offshore?t('选择城市','Pick a city'):t('看看天气','Check weather')):
    loading&&!wx?t('查天气中…','Checking…'):
    wx?cityLabel(city)+' '+degrees(wx.current.temp)+' '+sky(wx.current.code):t('天气暂缺 · 重试','Retry weather');
  const detail=wx?[
    cityLabel(city),sky(wx.current.code),t('体感 ','Feels ')+degrees(wx.current.feels),
    t('今日 ','Today ')+Math.round(wx.current.min)+'–'+Math.round(wx.current.max)+'°C',
    t('降水 ','Rain ')+(Number.isFinite(wx.current.pop)?wx.current.pop+'%':'–')
  ].join(' · '):label;
  $('#weather span').textContent=label;
  $('#weather').title=detail;
}
async function query(endpoint,args){
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),7000);
  try{
    const r=await fetch(endpoint+'?'+new URLSearchParams(args),{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'});
    if(!r.ok)throw Error();
    return await r.json()
  }finally{clearTimeout(timeout)}
}
async function refreshWeather(){
  const id=++requestId;
  loading=!!city;lastAttempt=Date.now();showWeather();
  if(!city)return;
  try{
    const data=await query('https://api.open-meteo.com/v1/forecast',{
      latitude:city.lat,longitude:city.lon,timezone:'auto',forecast_days:1,
      current:'temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m',
      daily:'temperature_2m_max,temperature_2m_min,precipitation_probability_max'
    });
    const cur=data.current,day=data.daily;
    if(id!==requestId)return;
    if(!Number.isFinite(cur?.temperature_2m)||!Number.isInteger(cur?.weather_code))throw Error();
    wx={at:Date.now(),current:{
      temp:cur.temperature_2m,feels:cur.apparent_temperature,code:cur.weather_code,
      humidity:cur.relative_humidity_2m,wind:cur.wind_speed_10m,
      max:day?.temperature_2m_max?.[0],min:day?.temperature_2m_min?.[0],pop:day?.precipitation_probability_max?.[0]
    }};
    try{localStorage.setItem(wxKey,JSON.stringify({city,wx}))}catch{}
  }catch{
    if(id===requestId&&!(wx&&Date.now()-wx.at<freshFor))wx=null
  }finally{if(id===requestId){loading=false;showWeather();renderWelcome()}}
}
function chooseCity(next){
  if(city?.name!==next?.name)wx=null;
  city=next?{name:next.name,en:next.en,lat:next.lat,lon:next.lon}:null;
  try{
    if(city)localStorage.setItem(cityKey,JSON.stringify(city));else localStorage.removeItem(cityKey);
    if(city)localStorage.removeItem(offKey);else localStorage.setItem(offKey,'1');
    localStorage.removeItem(wxKey)
  }catch{}
  locating=false;
  panel.close();renderWelcome();return refreshWeather()
}
async function nameAt(lat,lon,fallback){
  try{
    const rev=await query('https://api.bigdatacloud.net/data/reverse-geocode-client',{latitude:lat,longitude:lon,localityLanguage:en?'en':'zh-Hans'});
    const name=(rev.city||rev.locality||'').replace(/[市都區区县]$/,'');
    if(name)return name
  }catch{}
  return fallback||''
}
const guessAge=()=>{try{const c=JSON.parse(localStorage.getItem(guessKey));return Number.isFinite(c?.at)?Date.now()-c.at:Infinity}catch{return Infinity}};
async function guessCity(force){
  if(force)try{localStorage.removeItem(guessKey)}catch{}
  try{const c=JSON.parse(localStorage.getItem(guessKey));if(isCity(c?.city)&&Date.now()-(c.at||0)<guessFor)return c.city}catch{}
  const sources=[
    ['https://ipwho.is/',{fields:'success,city,country_code,latitude,longitude'}],
    ['https://ipinfo.io/json',{}]
  ];
  for(const [url,args] of sources){
    try{
      const ip=await query(url,args);
      const coords=Number.isFinite(ip?.latitude)?[ip.latitude,ip.longitude]:String(ip?.loc||'').split(',').map(Number);
      if(!Number.isFinite(coords[0])||!Number.isFinite(coords[1]))continue;
      const name=await nameAt(coords[0],coords[1],ip.city);
      const cc=String(ip.country_code||ip.country||'').toUpperCase();
      const found={name:name||t('你的位置','Your area'),en:ip.city||name,lat:coords[0],lon:coords[1],auto:true,country:cc,foreign:!!cc&&cc!=='CN'};
      if(!isCity(found))continue;
      try{localStorage.setItem(guessKey,JSON.stringify({at:Date.now(),city:found}))}catch{}
      return found
    }catch{}
  }
  return null
}
async function locate(force){
  locating=true;showWeather();
  const before=city?.auto?cityLabel(city):'';
  const found=await guessCity(force);
  locating=false;
  // 手动选过的城市优先，自动城市才允许被网络定位更新
  if(found&&(!city||city.auto)){
    if(found.foreign&&homeTz&&!force){
      offshore=found;
      city=null;
      try{localStorage.removeItem(cityKey);localStorage.removeItem(wxKey);localStorage.removeItem(guessKey)}catch{}
      wx=null;showWeather();renderWelcome();return
    }
    offshore=null;
    city=found;
    await refreshWeather();
    if(before&&before!==cityLabel(found))notify(t('网络定位已更新为 '+cityLabel(found),'Location updated to '+cityLabel(found)))
  }
  showWeather();renderWelcome()
}
function wxCard(){
  if(!wx||!city)return '';
  const c=wx.current,row=(k,v)=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>';
  return '<div class="wxcard"><div class="head"><b>'+degrees(c.temp)+'</b><span>'+sky(c.code)+' · '+escapeText(cityLabel(city))+'</span></div><dl class="wxgrid">'+
    row(t('体感','Feels'),degrees(c.feels))+
    row(t('今日','Today'),Math.round(c.min)+'–'+Math.round(c.max)+'°C')+
    row(t('降水概率','Rain'),Number.isFinite(c.pop)?c.pop+'%':'–')+
    row(t('湿度','Humidity'),Number.isFinite(c.humidity)?c.humidity+'%':'–')+
    row(t('风速','Wind'),Number.isFinite(c.wind)?Math.round(c.wind)+' km/h':'–')+
    row(t('更新','Updated'),new Date(wx.at).toLocaleTimeString(en?'en-US':'zh-CN',{hour:'2-digit',minute:'2-digit'}))+
    '</dl></div>'
}
function weatherPanel(){
  const choices=[
    ['杭州','Hangzhou',30.27,120.16],['北京','Beijing',39.90,116.41],
    ['上海','Shanghai',31.23,121.47],['泉州','Quanzhou',24.87,118.68],
    ['厦门','Xiamen',24.48,118.09],['深圳','Shenzhen',22.54,114.06],
    ['广州','Guangzhou',23.13,113.26],['成都','Chengdu',30.57,104.07]
  ].map(([cn,eng,lat,lon])=>({name:cn,en:eng,lat,lon}));
  display('<h2 id="panelTitle">'+t('想看哪里的天气？','Weather in which city?')+'</h2>'+wxCard()+
    (city?'<div class="chosen"><strong>'+escapeText(cityLabel(city))+'</strong><button id="again">'+t('刷新','Refresh')+'</button>'+
      '<button id="forget">'+t('清除城市','Clear city')+'</button></div>':'')+
    (city?.auto?'<p class="note autoNote">'+t('城市是按网络出口大致判断的：开着代理或 VPN 时，会显示节点所在城市。不准就在下面换。','City is guessed from your network exit — with a proxy or VPN it shows the node’s city. Pick another below if it’s off.')+'</p>':'')+
    (offshore&&!city?'<p class="note autoNote">'+t('网络出口显示在'+cityLabel(offshore)+'（境外），但你的设备时区是北京时间，可能还开着代理，所以没有采用这个结果。关掉代理后点下面「按网络重新定位」，或者直接选城市。','Your network exit is in '+cityLabel(offshore)+' while the device time zone is China Standard Time — likely still on a proxy, so that result was ignored. Turn it off and re-locate, or just pick a city.')+'</p>':'')+
    (autoLocate?'<p class="note"><button id="relocate" class="smallBtn">'+t('按网络重新定位','Use my network location')+'</button></p>':'')+
    '<form id="lookup"><input required maxlength="64" aria-label="'+t('城市名','City')+'" placeholder="'+t('输入城市名','Enter a city')+'"><button class="smallBtn active">'+t('搜索','Search')+'</button></form>'+
    '<div id="cities" aria-live="polite"></div><p class="note">'+t('城市只记在这个浏览器里，不用开定位权限。','Your city stays in this browser; no location permission needed.')+'</p>'+
    '<a class="credit" href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Weather by Open-Meteo</a>');
  if(city&&!wx)refreshWeather().then(()=>{if(wx&&panel.open)weatherPanel()});
  if($('#relocate'))$('#relocate').onclick=()=>{panel.close();locate(true)};
  if(city){
    $('#again').onclick=()=>chooseCity(city);
    $('#forget').onclick=()=>chooseCity(null)
  }
  const box=$('#cities');
  function list(cities){
    box.replaceChildren();
    for(const c of cities){
      const button=document.createElement('button');button.className='smallBtn';
      button.textContent=[cityLabel(c),c.region].filter(Boolean).join(' · ');
      button.onclick=()=>chooseCity({name:c.name,en:c.en,lat:c.lat,lon:c.lon});box.append(button)
    }
  }
  list(choices);
  let seq=0;
  $('#lookup').onsubmit=async e=>{
    e.preventDefault();
    const name=e.target.querySelector('input').value.trim();
    if(!name)return;
    const id=++seq;
    const local=choices.filter(c=>[c.name,c.en].some(n=>String(n).toLowerCase()===name.toLowerCase()));
    if(local.length)return list(local);
    box.textContent=t('找找看…','Searching…');
    try{
      const result=await query('https://geocoding-api.open-meteo.com/v1/search',{name,count:6,language:en?'en':'zh'});
      if(seq!==id)return;
      const found=(result.results||[]).map(c=>({name:c.name,en:c.name,region:[c.admin1,c.country].filter(Boolean).join(' '),lat:c.latitude,lon:c.longitude})).filter(isCity);
      if(found.length)list(found);else box.textContent=t('没找到这个城市，试试完整的市名。','Try the full city name.')
    }catch{if(seq===id)box.textContent=t('暂时连不上天气服务，请稍后再试。','Weather service unavailable. Try again later.')}
  }
}
$('#weather').onclick=weatherPanel;
function tick(){
  updateTime();
  if(city&&!document.hidden&&Date.now()-lastAttempt>=freshFor)refreshWeather()
}
setInterval(tick,15000);
document.addEventListener('visibilitychange',tick);
init();
if(city){
  refreshWeather();
  // 自动定位的城市超过缓存时长（比如刚关掉代理），后台按当前网络再确认一次
  if(city.auto&&autoLocate&&!flag(offKey)&&guessAge()>guessFor)locate();
}else if(autoLocate&&!flag(offKey))locate();
