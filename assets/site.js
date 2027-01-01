'use strict';
(() => {
  const {tracks,acts,sets,value,format,time,lagText} = window.Bio;
  const $=q=>document.querySelector(q), $$=q=>[...document.querySelectorAll(q)];
  const tau=2*Math.PI, clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), wrap=h=>(h%24+24)%24;
  const pad=x=>String(x).padStart(2,'0');
  const peaks=t=>t.peaks;
  const height=v=>50-(v-1)*76;
  const polar=(a,r,c=300)=>[c+r*Math.sin(a),c-r*Math.cos(a)];
  const point=(hour,r,c=300)=>polar(tau*hour/24,r,c);
  const line=([x,y],[u,v],col,w=1,extra='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" stroke="'+col+'" stroke-width="'+w+'" '+extra+'/>';
  const circle=([x,y],r,fill,stroke='none',w=1,extra='')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+w+'" '+extra+'/>';
  const label=([x,y],text,size,col,more='')=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" text-anchor="middle" dominant-baseline="central" fill="'+col+'" '+more+'>'+text+'</text>';
  const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
  const glyph=path=>'<svg aria-hidden="true" viewBox="0 0 24 24">'+path+'</svg>';
  const paths={
    dna:'<path d="M5 2c0 10 14 10 14 20M19 2c0 10-14 10-14 20M6 5h12M9 9h6m-6 6h6m-9 4h12"/>',
    rna:'<path d="M6 2c0 9 12 11 12 20M7 6h11M9.5 10H16m-3 4H8m9 4H5"/>',
    protein:'<path d="m6 7 5 4 6-6m-6 6 6 6m-6-6-6 7"/><circle cx="5" cy="6" r="2.2"/><circle cx="18" cy="4" r="2"/><circle cx="18" cy="18" r="2.5"/><circle cx="4" cy="19" r="2"/><circle cx="11" cy="11" r="2.2"/>',
    mito:'<path d="M4 10C0 16 3 23 10 20S23 11 21 6 9 2 4 10Zm2 6c2 2-1-7 3-5l3 3c2 1-2-7 1-6l3 3q1 0 1-4"/>',
    fold:'<path d="M3 8c2-4 5-5 7 1l3 7c2 5 5 4 7 0M3 13q3-5 6 2t7 5M8 3q5-1 7 6t6 2M4 18l2 3"/>',
    recycle:'<path d="M3 11a9 9 0 0 1 16-5l1 2m0-5v5h-5m6 5a9 9 0 0 1-16 5l-1-2m0 5v-5h5"/><circle cx="12" cy="12" r="2"/>',
    bolt:'<path d="M14 2 4 14h7l-1 8 10-13h-7Z"/>',
    supply:'<path d="m12 2 9 5v10l-9 5-9-5V7Zm0 6v8m-4-4h8"/>',
    balance:'<path d="M2 12h20M5 6h14m-14 12h14"/><circle cx="9" cy="6" r="2" fill="#0b1b2b"/><circle cx="15" cy="18" r="2" fill="#0b1b2b"/>'
  };
  let hour=8,selected=1,playing=false,view='waves',rate=1,prevTime=0,animation=0,lastMinute=-1;
  const main=$('main'),board=$('.board'),scrub=$('#scrub'),cell=$('#cell');

  // Small clusters and fine wave fronts crossing the field behind the cell.
  function backdrop(){
    const canvas=$('#field'), w=canvas.clientWidth,h=canvas.clientHeight;
    const scale=Math.min(devicePixelRatio||1,2);
    canvas.width=w*scale;canvas.height=h*scale;
    const ctx=canvas.getContext('2d');ctx.scale(scale,scale);
    let seed=97;
    function random(){seed=(seed*16807)%2147483647;return seed/2147483647}
    const mobile=w<=740, origin=mobile ? .51 : .73;
    for(let n=0;n<25;n++){
      ctx.beginPath();
      const f=n/24;
      for(let i=-2;i<=w+2;i+=3){
        const x=i/w;
        const y=h*((mobile ? .85 : .72)+.082*Math.cos(8*x+4*f)+.082*Math.sin(x*13+1.6*f)+(f-.5)*.16-.28*(x-origin));
        if(i===-2)ctx.moveTo(i,y);else ctx.lineTo(i,y);
      }
      const g=ctx.createLinearGradient(0,0,w,0);
      g.addColorStop(0,'rgba(54,196,194,.06)');g.addColorStop(.26,'rgba(74,142,183,.015)');g.addColorStop(.57,'rgba(79,178,193,.13)');g.addColorStop(.8,'rgba(105,138,217,.075)');g.addColorStop(1,'rgba(65,200,193,.18)');
      ctx.strokeStyle=g;ctx.lineWidth=.7;ctx.stroke();
    }
    for(let i=0;i<w*h/950;i++){
      const x=random(),y=random();
      const light=mobile?(y>.44?1:.13):x>.43?1:.18;
      const a=(.1+random()*.52)*light, s=.28+1.2*Math.pow(random(),4);
      const c=random()>.84?'156,160,240':'105,221,219';
      ctx.fillStyle='rgba('+c+','+a+')';
      ctx.beginPath();ctx.arc(x*w,y*h,s,0,tau);ctx.fill();
      if(s>1.15){
        const g=ctx.createRadialGradient(x*w,y*h,0,x*w,y*h,s*5);
        g.addColorStop(0,'rgba('+c+','+a*.7+')');g.addColorStop(1,'rgba('+c+',0)');
        ctx.fillStyle=g;ctx.fillRect(x*w-s*5,y*h-s*5,s*10,s*10);
      }
    }
    for(let [x,y,r] of (mobile?[[.07,.55,20],[.92,.89,30]]:[[.46,.24,29],[.9,.82,38],[.45,.72,16],[.97,.25,17],[.06,.91,23]])){
      ctx.save();ctx.translate(w*x,h*y);ctx.rotate(x*13);
      for(let j=0;j<6;j++){
        const x1=r*Math.cos(j*tau/6),y1=r*Math.sin(j*tau/6);
        ctx.strokeStyle='#75cad927';ctx.lineWidth=1;
        ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(r*Math.cos((j+1)*tau/6),r*Math.sin((j+1)*tau/6));ctx.stroke();
        if(j%3===0){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(1.85*x1,1.85*y1);ctx.stroke()}
        ctx.fillStyle='#75cad953';ctx.beginPath();ctx.arc(x1,y1,1.6,0,tau);ctx.fill();
      }
      ctx.restore();
    }
  }
  new ResizeObserver(backdrop).observe($('#overview'));

  const dial=$('#dial'),radius=252;
  let clock=circle([300,300],radius,'none','#487484',1)+circle([300,300],228,'none','#76cac23b',.9,'stroke-dasharray="1 5"');
  for(let n=0;n<144;n++){
    const major=n%6===0,mark=n%18===0;
    clock+=line(point(n/6,mark?232:major?236:243),point(n/6,248),mark?'#8ebcca':major?'#718fa5':'#456274',major?1.6:1);
    if(mark)clock+=label(point(n/6,280),pad(n/6),16,'#abc0d2','data-mark="'+(n/6)+'"');
  }
  clock+=circle([300,300],radius,'none','#79e8d1',2.4,'id="progress" transform="rotate(-90 300 300)"');
  clock+='<g id="hand">'+circle([0,0],17,'#7cffe023')+circle([0,0],10,'#7cffe037')+circle([0,0],6,'#acffe7','#85efd5',1.6)+'</g>';
  dial.innerHTML=clock;
  const smallDial=matchMedia('(max-width:970px)');
  const marks=$$('[data-mark]'),now=$('#dialTime'),hand=$('#hand'),progress=$('#progress');
  // Organelles stay fixed. Tiny luminous tracers show changes in the model.
  const inside=$('#inside');inside.width=inside.height=850;
  const ctx=inside.getContext('2d');ctx.scale(850,850);
  // Reveal the matching act while playing or exploring. Keep a stable text area.
  const intro=$('.intro'),introTag=$('#introTag'),tagline=introTag.textContent;
  const captions=[
    'This message encodes the clock protein BMAL1. Its abundance varies throughout the model day.',
    'The PER2 message peaks before its protein. The two signals overlap for much of the day.',
    'PER2 protein accumulates over time. Its peak follows the RNA peak by '+lagText+' in this model.',
    'The average rises for messages linked to respiration. The rate of oxygen use is a separate quantity.',
    'The messages for protein folding reach two peaks in a day. The model places them 12 hours apart.',
    'Some messages linked to recycling rise while others stay steady. Their average hides that variation.',
    'A short burst of work draws on ATP. Regeneration keeps the available amount close to steady.',
    'Production and use track each other closely. Their small difference changes the amount of ATP.',
    'The ATP pool stays near its daily mean even while production and use change throughout the day.'
  ];
  let tracking=false;
  function tellStory(on){
    tracking=on;intro.classList.toggle('tracking',on);
    if(!on)introTag.textContent=tagline;
  }
  // Narrate a nearby peak. Highlight a bookmark only when it matches.
  function focusIndex(h){
    let distance=Infinity,which=0;
    tracks.forEach((track,i)=>track.peaks.forEach(t=>{
      const d=Math.abs(wrap(h-t+12)-12);
      if(d<distance){distance=d;which=i}
    }));
    return which;
  }
  function light(x,y,r,c,strength){
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,c);g.addColorStop(1,c+'00');
    ctx.globalAlpha=clamp(strength,0,1);ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
  }
  function lightCell(h){
    ctx.clearRect(0,0,1,1);
    const strengthAt=i=>clamp(.5+(value(tracks[i],h)-1)*.85,0,1);
    const nuclei=Math.max(strengthAt(0),strengthAt(1)),energy=strengthAt(7),recycle=strengthAt(5);
    const glow=tracking ? .35 : 0;
    light(.56,.38,.113,'#c678ff',glow*strengthAt(0));
    light(.44,.51,.111,'#ed9abc',glow*strengthAt(2));
    light(.60,.56,.11,'#ed9abc',glow*strengthAt(2));
    light(.51,.47,.20,'#ac71fe',.26*nuclei);
    for(const [x,y] of [[.23,.32],[.67,.22],[.21,.68],[.70,.75]])light(x,y,.102,'#ff8530',.32*energy+glow*energy*.65);
    for(const [x,y] of [[.417,.141],[.777,.385],[.128,.562],[.39,.85],[.80,.64]])light(x,y,.06,'#fbd057',.53*recycle+glow*recycle);
    for(let i=0;i<78;i++){
      const f=(i*.61803399+h/6)%1, a=2.4*i+.34*f;
      const r=.176+f*.222;
      const x=.51+Math.cos(a)*r,y=.48+Math.sin(a)*r;
      const strength=Math.sin(f*Math.PI)*(.26+.74*strengthAt(i%9));
      light(x,y,.019,tracks[i%9].color,strength*.72);
      ctx.globalAlpha=strength;ctx.fillStyle='#e5ffff';ctx.beginPath();ctx.arc(x,y,.004,0,tau);ctx.fill();
    }
    ctx.globalAlpha=1;
  }

  // The atlas shares the same time, placement and color definitions in both views.
  $('#ticks').innerHTML=Array.from({length:9},(_,i)=>'<span style="left:'+i*12.5+'%">'+pad(i*3)+'</span>').join('');
  function makeWave(t,i){
    let d='';
    for(let k=0;k<=1440;k++)d+=(k?'L':'M')+(k*2/3).toFixed(2)+' '+height(value(t,k/60)).toFixed(3);
    return '<div class="track" style="--c:'+t.color+'" data-row="'+i+'">'+
      '<button class="track-label" data-track="'+i+'" aria-pressed="false">'+glyph(paths[t.icon])+'<span>'+t.name+'<small>'+['Abundance','Group mean',i===8?'Amount':'Rate'][Math.floor(i/3)]+'</small></span></button>'+
      '<div class="plot" aria-hidden="true"><svg viewBox="0 0 960 100" preserveAspectRatio="none">'+
      '<defs><linearGradient id="fade'+i+'" x2="0" y2="1"><stop stop-color="'+t.color+'" stop-opacity=".24"/><stop offset="1" stop-color="'+t.color+'" stop-opacity="0"/></linearGradient></defs>'+
      '<path stroke="none" fill="url(#fade'+i+')" d="'+d+'V100H0Z"/>'+
      '<path d="M0 50H960" stroke="currentColor" opacity=".22" stroke-dasharray="2 5" stroke-width="1" vector-effect="non-scaling-stroke"/>'+
      '<path d="'+d+'" vector-effect="non-scaling-stroke"/></svg><div class="bar"></div><div class="point"></div></div>'+
      '<span class="level"></span></div>';
  }
  $('#rows').innerHTML=tracks.map(makeWave).join('');
  const rows=$$('.track'),levels=$$('.level');
  $('#wheelList').innerHTML=tracks.map((t,i)=>'<button data-track="'+i+'" style="--c:'+t.color+'" aria-pressed="false">'+t.name+'<span>'+peaks(t).map(time).join(' · ')+'</span></button>').join('');
  const wheel=$('#polar');
  let face='';
  for(let n=0;n<96;n++){
    face+=line(point(n/4, n%4?214:207,250),point(n/4,219,250),n%4?'#2a4758':'#7da0b1',1.5);
    if(n%8===0)face+=label(point(n/4,236,250),pad(n/4),15,'#b4cbdd');
  }
  const nodes=[];
  tracks.forEach((t,i)=>{
    const r=195-16*i;
    face+='<g data-orbit="'+i+'">'+circle([250,250],r,'none',t.color,1.25,'opacity=".36"');
    for(const k of peaks(t)){
      const pos=point(k,r,250);
      nodes.push([pos,i,k]);
      face+=circle(pos,6,t.color,'#081a29',1.7);
    }
    face+='</g>';
  });
  face+='<g id="needle">'+line([250,197],[250,44],'#c3faed',1.7)+circle([250,44],4,'#e4fff8')+'</g>';
  face+=label([250,249],'08:00',26,'#f0ffff','id="wheelTime"');
  wheel.innerHTML=face;

  function clockFace(t,el){
    let s=circle([130,130],107,'#0a1929','#2b4258',1)+circle([130,130],82,'none',t.color,1,'opacity=".26"');
    for(let i=0;i<96;i++){
      const r=i%4?98:93;
      s+=line(point(i/4,r,130),point(i/4,101,130),t.color,i%4?1:1.5,'opacity="'+(i%4 ? .27 : .66)+'"');
    }
    const top=t.peak/t.period*tau;
    s+=circle(polar(top,82,130),6,t.color);
    s+='<g class="turn">'+line([130,77],[130,48],t.color,2)+circle([130,48],11,t.color,'none',1,'opacity=".23"')+circle([130,48],4,'white')+'</g>';
    s+=label([130,119],t.period+' h',38,t.color)+label([130,152],'PERIOD',11,'#a3bccd','letter-spacing="2"');
    s+=label([130,9],'0',13,'#a9c0d2')+label([251,130],t.period/4,13,'#a9c0d2')+label([130,251],t.period/2,13,'#a9c0d2')+label([9,130],3*t.period/4,13,'#a9c0d2');
    el.innerHTML=s;
  }
  clockFace(tracks[1],$('#daily'));clockFace(tracks[4],$('#half'));
  const phaseIcons=['rna','bolt','protein','recycle'];
  $('#stages').innerHTML=acts.map((a,i)=>'<button class="stage" data-act-id="'+i+'">'+glyph(paths[phaseIcons[i]])+'<span><b>'+a.name+'</b><small>Peak · '+time(tracks[a.id].peak)+'</small></span></button>').join('');
  const stageButtons=$$('.stage'),clockLabels=$$('[data-hour]'),actLabels=$$('[data-act]'),orbits=$$('[data-orbit]');
  const daily=$('#daily .turn'),half=$('#half .turn'),needle=$('#needle'),wheelTime=$('#wheelTime');
  // Overlay signals in common units. The ATP detail is explicitly magnified.
  let pair=0,set=0,zoomPool=false,comparison=[];
  const chartFrame=$('#chartFrame'),compareTime=$('#compareTime'),compareHand=$('#compareHand');
  const mainTracks=()=>pair===0?[1,2]:pair===1?[set+3]:zoomPool?[8]:[6,7,8];
  const bounds=()=>zoomPool&&pair===2?[95,105]:[40,160];
  const pct=(v,n=1)=>(100*v).toFixed(n)+'%';
  function yPlot(v){
    const [low,high]=bounds();
    return 100*(high-v*100)/(high-low);
  }
  function drawComparison(){
    const [low,high]=bounds(),compact=low===95;
    const grid=compact?[95,97.5,100,102.5,105]:[40,70,100,130,160];
    const marks=[];
    const svgParts=[];
    for(const t of grid){
      const y=yPlot(t/100);
      marks.push('<span class="y-tick" style="top:'+y+'%">'+t+'%</span>');
      svgParts.push('<path d="M0 '+y+'H1440" stroke="'+(t===100?'#9bb8c8':'#253d4d')+'" stroke-width="1" vector-effect="non-scaling-stroke" '+(t===100?'stroke-dasharray="4 5"':'')+'/>');
    }
    for(let t=0;t<=24;t+=3){
      marks.push('<span class="x-tick" style="left:'+t*100/24+'%">'+pad(t)+'</span>');
      svgParts.push('<path d="M'+t*60+' 0v100" stroke="#294253" stroke-width="1" vector-effect="non-scaling-stroke"/>');
    }
    function plot(values,color,width,extra=''){
      let d='';
      for(let m=0;m<=1440;m++)d+=(m?' L':'M')+m+' '+yPlot(values[m%1440]).toFixed(4);
      svgParts.push('<path d="'+d+'" stroke="'+color+'" stroke-width="'+width+'" vector-effect="non-scaling-stroke" '+extra+'/>');
    }
    comparison=mainTracks().map(i=>tracks[i]);
    if(pair===1)sets[set].members.forEach((a,i)=>plot(a,i>5?'#91a9b0':'#77a5b6',1,'opacity=".49"'));
    if(pair===0){
      const x=tracks[1].peak*60;
      svgParts.push('<rect x="'+x+'" width="'+(tracks[2].peak*60-x)+'" height="100" fill="#bca2ff13"/>');
      for(const t of comparison){
        const peak=t.peak*60;
        svgParts.push('<path d="M'+peak+' 0v100" stroke="'+t.color+'" opacity=".7" stroke-dasharray="2 4" stroke-width="1.4" vector-effect="non-scaling-stroke"/>');
      }
    }
    for(const t of comparison){
      const dashed=t===tracks[7];
      plot(t.values,t.color,dashed?2.5:2.35,dashed?'stroke-dasharray="7 5"':'');
    }
    chartFrame.innerHTML=marks.join('')+'<svg viewBox="0 0 1440 100" preserveAspectRatio="none" aria-hidden="true">'+svgParts.join('')+'</svg>';
    compareHand.innerHTML=comparison.map(t=>'<i style="--c:'+t.color+'"></i>').join('');
    $('#legend').innerHTML=comparison.map(t=>'<span style="--c:'+t.color+'" class="'+(t===tracks[7]?'dash':'')+'">'+t.name+' <b></b></span>').join('')+
      (pair===1?'<span class="members" style="--c:#95b1bf">Individual profiles</span>':'');
    $('#setOptions').hidden=pair!==1;
    $('#zoomPool').hidden=pair!==2;
    $('#zoomPool').textContent=zoomPool?'Show both rates':'Zoom in on the pool';
    $('#zoomPool').setAttribute('aria-pressed',zoomPool);
    $('#jumpMessage').hidden=pair!==0;
    $$('[data-pair]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.pair)===pair));
    $$('[data-set]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.set)===set));
    $('#pairLabel').textContent=['Time between peaks','Average of eight profiles',zoomPool?'Pool detail · 95–105%':'ATP homeostasis'][pair];
    if(pair===0){
      $('#pairTitle').textContent=lagText;
      $('#pairDescription').textContent='PER2 mRNA peaks at '+time(tracks[1].peak)+' and the protein at '+time(tracks[2].peak)+'. The shading marks the gap. Earlier messages contribute to the protein still present, smoothing and delaying its peak in this model.';
    }else if(pair===1){
      $('#pairTitle').textContent=tracks[set+3].name;
      $('#pairDescription').textContent='The bold curve averages eight fictional RNA profiles. Six vary and two stay flat at 100%. The mean hides some of their differences. '+(set===1?'This set repeats twice a day.':'A higher value tells us about RNA levels, not the rate of a reaction.');
    }else{
      $('#pairDescription').textContent=zoomPool?
        'This close-up magnifies the small changes in the amount of ATP. The vertical scale now runs from 95% to 105% of the daily mean.':
        'ATP use and production track each other closely. Their difference changes the size of the pool. Zoom in to see how the pool responds when demand briefly rises.';
    }
    $('#compareLink').innerHTML=(pair===0?'Go to protein peak':pair===1?'Go to group peak':'Go to peak ATP use')+' '+icon('arrow');
  }
  function updateComparison(){
    const h=Math.round(hour*60)/60;
    compareTime.value=Math.round(h*60);
    compareTime.setAttribute('aria-valuetext',time(h)+' model time');
    compareHand.style.left=h/24*100+'%';
    const nums=$$('#legend b');
    comparison.forEach((track,i)=>{
      const v=value(track,h);
      compareHand.children[i].style.top=yPlot(v)+'%';
      nums[i].textContent=pct(v);
    });
    if(pair===2){
      const change=value(tracks[7],h)-value(tracks[6],h);
      $('#pairTitle').textContent=Math.abs(change)<.0005?'Nearly balanced':change>0?'Pool rising':'Pool falling';
      const label='Production '+pct(value(tracks[7],h),2)+', use '+pct(value(tracks[6],h),2)+'.';
      $('#pairRates').textContent=label;
    }else $('#pairRates').textContent='';
  }
  function showComparison(v){
    pair=v;zoomPool=false;drawComparison();updateComparison();
  }
  compareTime.oninput=()=>seek(+compareTime.value/60);
  for(const b of $$('[data-pair]'))b.onclick=()=>showComparison(+b.dataset.pair);
  for(const b of $$('[data-set]'))b.onclick=()=>{set=+b.dataset.set;showComparison(1)};
  $('#zoomPool').onclick=()=>{zoomPool=!zoomPool;drawComparison();updateComparison()};
  $('#jumpMessage').onclick=()=>seek(tracks[1].peak);
  $('#compareLink').onclick=()=>seek(tracks[pair===0?2:pair===1?set+3:6].peak);
  for(const b of $$('[data-compare]'))b.onclick=()=>{
    showComparison(+b.dataset.compare);
    seek(tracks[[1,3,6][pair]].peak);
    location.hash='compare';$('#compare').scrollIntoView({block:'start'});
  };
  $('#count').oninput=e=>{
    const n=Number(e.target.value);
    $('#share').textContent=n+' of 20 · '+n*5+'%';
    $('#enrichRatio').textContent=(n/2).toFixed(2)+'×';
    e.target.setAttribute('aria-valuetext',n+' out of 20');
  };
  drawComparison();
  function update(force=false){
    const t=time(hour),minute=Math.round(hour*60),pct=minute/1440*100+'%';
    const [x,y]=point(hour,radius),[left,top]=point(hour,smallDial.matches?252:286);
    hand.setAttribute('transform','translate('+x+' '+y+')');
    progress.setAttribute('stroke-dasharray',tau*radius*hour/24+' '+tau*radius);
    now.style.left=left/6+'%';now.style.top=top/6+'%';
    now.style.marginLeft=smallDial.matches?'0':(9*Math.sin(hour*tau/24))+'px';
    for (const a of marks) {
      const dist=Math.abs(wrap(hour-Number(a.dataset.mark)+12)-12);
      a.style.opacity=clamp((dist-1.06)/.46,0,1);
    }
    lightCell(hour);
    scrub.value=hour;scrub.style.setProperty('--pct',pct);
    board.style.setProperty('--pct',pct);
    for(const [i,r] of rows.entries()){
      const v=value(tracks[i],minute/60);
      r.style.setProperty('--y',height(v)+'%');
      const f=format(tracks[i],v);if(levels[i].textContent!==f)levels[i].textContent=f;
    }
    needle.setAttribute('transform','rotate('+hour*15+' 250 250)');
    daily.setAttribute('transform','rotate('+hour*15+' 130 130)');
    half.setAttribute('transform','rotate('+hour*30+' 130 130)');
    if(minute===lastMinute&&!force)return;
    lastMinute=minute;
    updateComparison();
    now.textContent=wheelTime.textContent=t;
    clockLabels.forEach(el=>el.textContent=t);
    scrub.setAttribute('aria-valuetext',t+' model time');
    cell.setAttribute('aria-valuenow',hour.toFixed(3));cell.setAttribute('aria-valuetext',t+' model time');
    const act=focusIndex(minute/60);
    if(tracking){
      const tag='Model '+t+' · '+tracks[act].name;
      if(introTag.textContent!==tag){
        introTag.textContent=tag;
        $('#liveText').textContent=captions[act];
      }
    }
    if($('#story').textContent!==captions[act]){
      stageButtons.forEach((b,i)=>b.setAttribute('aria-pressed',acts[i].id===act));
      actLabels.forEach(el=>el.textContent=tracks[act].name);
      $('#story').textContent=captions[act];
    }
    const target=peaks(tracks[selected]).find(p=>p>minute/60+.00001)??tracks[selected].peak;
    const peak=$('#peak');
    if(peak.dataset.peakHour!==String(target)){
      peak.dataset.peakHour=target;peak.innerHTML='Peak at '+time(target)+' '+icon('arrow');
    }
  }
  function selectTrack(i){
    selected=i;const t=tracks[i];
    board.style.setProperty('--accent',t.color);
    for (const b of $$('[data-track]'))b.setAttribute('aria-pressed',+b.dataset.track===i);
    rows.forEach((row,n)=>row.classList.toggle('selected',n===i));
    orbits.forEach((o,n)=>{
      const arc=o.firstElementChild;
      arc.setAttribute('opacity',i===n?'.98':'.32');arc.setAttribute('stroke-width',i===n?2.5:1);
      for(const marker of [...o.children].slice(1))marker.setAttribute('r',i===n?8:6);
    });
    $('#category').textContent=t.group;
    $('#trackTitle').textContent=t.name;
    $('#description').textContent=t.description;
    update(true);
  }
  function switchView(v){
    view=v;
    $('#waveView').hidden=v!=='waves';$('#wheelView').hidden=v!=='wheel';
    $$('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===v));
    $('#instructions').textContent=v==='waves'?'Drag across a wave to move through the day. Select a name to learn more.':'Drag the hand to move through the day. Select a dot to jump to its peak.';
  }
  function animate(t){
    if(!playing)return;
    if(!prevTime)prevTime=t;
    const delta=Math.min(100,t-prevTime);prevTime=t;
    hour=wrap(hour+delta*rate/2000);update();
    animation=requestAnimationFrame(animate);
  }
  function play(on){
    if(playing===on)return;
    playing=on;cancelAnimationFrame(animation);prevTime=0;
    for(const b of $$('[data-play]')){
      b.querySelector('use').setAttribute('href',on?'#pause':'#play');
      const text=on?'Pause':'Play 24 hours';
      if(b.querySelector('b'))b.querySelector('b').textContent=text;
      b.setAttribute('aria-label',text);
    }
    if(on){tellStory(true);update(true);animation=requestAnimationFrame(animate)}
  }
  function seek(h){play(false);tellStory(true);hour=clamp(h,0,24);update(true)}
  function snap(h){seek(Math.round(h*60)/60)}
  function drag(el,move){
    let id=null,start=null;
    el.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0)return;
      id=e.pointerId;el.setPointerCapture(id);
      start=e.pointerType==='touch'&&getComputedStyle(el).touchAction==='pan-y'?[e.clientX,e.clientY]:null;
      if(!start)move(e,true);
    });
    el.addEventListener('pointermove',e=>{
      if(e.pointerId!==id)return;
      if(start){
        const dx=Math.abs(e.clientX-start[0]),dy=Math.abs(e.clientY-start[1]);
        if(dx<7&&dy<7)return;
        if(dy>dx){id=null;start=null;return}
        start=null;move(e,true);
      }else move(e,false);
    });
    el.addEventListener('pointerup',e=>{
      if(e.pointerId===id&&start)move(e,true);
      start=null;
    });
    el.addEventListener('lostpointercapture',()=>id=null);
  }
  function dialDrag(el,isWheel){
    drag(el,(e,first)=>{
      const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
      if(isWheel&&first){
        const dist=([[u,v]])=>Math.hypot(x*500+250-u,y*500+250-v);
        const found=nodes.filter(n=>dist(n)<13).sort((a,b)=>dist(a)-dist(b))[0];
        if(found){selectTrack(found[1]);seek(found[2]);return}
      }
      if(Math.hypot(x,y)<.075){if(first&&!isWheel)play(!playing);return}
      snap(wrap(Math.atan2(x,-y)*24/tau));
    });
  }
  dialDrag(cell,false);dialDrag($('#polarWrap'),true);
  cell.onkeydown=e=>{
    if(['ArrowRight','ArrowUp','ArrowLeft','ArrowDown','Home','End',' '].includes(e.key)){
      e.preventDefault();if(e.key===' '){play(!playing);return}
      seek(e.key==='Home'?0:e.key==='End'?24:wrap(hour+(['ArrowRight','ArrowUp'].includes(e.key)?1:-1)));
    }
  };
  for(const [i,el] of $$('.plot').entries())drag(el,(e,first)=>{
    const r=el.getBoundingClientRect();if(first)selectTrack(i);snap(24*(e.clientX-r.left)/r.width);
  });
  for(const b of $$('[data-track]'))b.onclick=()=>selectTrack(+b.dataset.track);
  for(const b of $$('[data-view]'))b.onclick=()=>switchView(b.dataset.view);
  for(const b of $$('[data-play]'))b.onclick=()=>play(!playing);
  for(const b of $$('[data-step]'))b.onclick=()=>seek(wrap(Math.round(hour*60)/60+Number(b.dataset.step)));
  for(const b of stageButtons)b.onclick=()=>{
    const i=acts[Number(b.dataset.actId)].id;
    selectTrack(i);seek(tracks[i].peak);
  };
  for(const b of $$('[data-look]'))b.onclick=()=>{
    switchView('waves');selectTrack(Number(b.dataset.look));seek(tracks[selected].peak);
    if(location.hash!=='#atlas')location.hash='atlas';
    section.scrollIntoView({block:'start'});
    rows[selected].querySelector('button').focus({preventScroll:true});
  };
  $('#peak').onclick=()=>seek(Number($('#peak').dataset.peakHour));
  $('#speed').onchange=e=>rate=Number(e.target.value);
  scrub.oninput=()=>seek(Number(scrub.value));
  document.addEventListener('visibilitychange',()=>{prevTime=0});
  selectTrack(selected);

  const expand=$('#expandBtn'),section=$('#atlas');
  function expandAtlas(on){
    document.body.classList.toggle('full',on);
    expand.setAttribute('aria-pressed',on);expand.setAttribute('aria-label',on?'Close atlas':'Expand atlas');
    expand.title=expand.getAttribute('aria-label');
    expand.querySelector('use').setAttribute('href',on?'#close':'#expand');
    for(const el of $$('header,footer,main>section:not(#atlas),.skip'))el.inert=on;
    if(!on)section.scrollIntoView({behavior:'instant'});
    $('#atlasBox').scrollTop=0;
    expand.focus({preventScroll:true});
  }
  expand.onclick=()=>expandAtlas(!document.body.classList.contains('full'));
  $('#methodLink').onclick=()=>{
    if(document.body.classList.contains('full'))expandAtlas(false);
    $('#model').open=true;
  };
  const nav=$('#nav'),menu=$('#menuBtn');
  function toggle(open){
    nav.classList.toggle('open',open);menu.setAttribute('aria-expanded',open);
    menu.querySelector('use').setAttribute('href',open?'#close':'#menu');
  }
  menu.onclick=()=>{
    const opening=!nav.classList.contains('open');
    toggle(opening);if(opening)nav.querySelector('a').focus();
  };
  nav.onfocusout=e=>{if(!nav.contains(e.relatedTarget)&&e.relatedTarget!==menu)toggle(false)};
  for(const a of $$('a[href="#overview"]'))a.addEventListener('click',()=>{
    if(!playing){tellStory(false);update(true)}
  });
  smallDial.addEventListener('change',()=>update(true));
  document.addEventListener('click',e=>{if(!menu.contains(e.target))toggle(false)});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){
      if(document.body.classList.contains('full'))expandAtlas(false);
      if(nav.classList.contains('open')){toggle(false);menu.focus()}
    }
  });
  const sections=[...main.querySelectorAll('section')];
  function activeSection(){
    if(document.body.classList.contains('full'))return;
    const y=$('header').offsetHeight+Math.min(innerHeight*.25,175);
    const visible=sections.filter(s=>s.getBoundingClientRect().top<=y);
    const current=scrollY+innerHeight>=document.documentElement.scrollHeight-5?'guide':(visible.at(-1)||sections[0]).id;
    for(const a of nav.children){
      if(a.hash==='#'+current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
    }
  }
  addEventListener('scroll',activeSection,{passive:true});addEventListener('resize',activeSection);activeSection();
})();
