/* Browser rendering, input and audio. No network requests or external libraries. */
(() => {
 'use strict';
 const $ = id => document.getElementById(id);
 const canvas = $('game'), ctx = canvas.getContext('2d');
 const { createGame, CONFIG, DIFFICULTIES } = window.SoloveyEngine;
 let difficulty = 'medium';
 try { const saved = localStorage.getItem('solovey-difficulty'); if (Object.hasOwn(DIFFICULTIES,saved)) difficulty = saved; } catch (_) {}
 let game = createGame(Math.random,difficulty), keys = {}, previous = 0, visualAltitude = 2.3;
 let best = 0, soundOn = true, audioContext, helpPaused = false;
 const mobileQuery = window.matchMedia('(any-pointer: coarse) and (max-width: 1400px), (max-width: 960px) and (max-height: 600px), (max-width: 600px)');
 const stick = window.SoloveyTouch.createJoystick(() => action('jump'));
 function getInput() {
   return {left: !!keys.left || stick.state.left, right: !!keys.right || stick.state.right, down: !!keys.down || stick.state.down};
 }
 function paintStick() {
   const radius = $('joystick').getBoundingClientRect().width * .32;
   $('joystick-knob').style.transform = `translate(${stick.state.x*radius}px,${stick.state.y*radius}px)`;
   $('joystick').classList.toggle('active',stick.state.x !== 0 || stick.state.y !== 0);
 }
 function clearInput() {
   keys = {}; stick.reset(); paintStick();
   document.querySelectorAll('[data-action]').forEach(button => button.classList.remove('active'));
 }
 function isPhonePortrait() { return mobileQuery.matches && window.innerHeight > window.innerWidth; }
 function updateMobileLayout() {
   const portrait = isPhonePortrait();
   document.body.classList.toggle('mobile-layout',mobileQuery.matches);
   document.body.classList.toggle('phone-portrait',portrait);
   $('rotate-notice').hidden = !portrait;
   document.querySelector('.game-shell').inert = portrait;
   clearInput();
   if (portrait && game.state.phase === 'playing') game.togglePause();
   if (portrait && $('rules').open) { helpPaused = false; $('rules').close(); }
   sync();
 }
 window.addEventListener('resize',updateMobileLayout);
 mobileQuery.addEventListener('change',updateMobileLayout);
 function loadBest() {
   try {
     const saved = localStorage.getItem(`solovey-best-${difficulty}`);
     const value = Number(saved ?? (difficulty === 'medium' ? localStorage.getItem('solovey-best') : 0));
     return Number.isFinite(value) && value > 0 ? value : 0;
   } catch (_) { return 0; }
 }
 best = loadBest();
 try { soundOn = localStorage.getItem('solovey-sound') !== 'off'; } catch (_) { /* Private storage can be unavailable. */ }
 const atlas = new Image(); atlas.src = 'assets/characters.png';
 const proneHero = new Image(); proneHero.src = 'assets/solovey-prone.png';
 const caneGrandma = new Image(); caneGrandma.src = 'assets/babulya-cane.png';
 const sprite = { hero: [100, 0, 470, 732], heroProne: [13, 62, 2146, 572], grandma: [600, 100, 700, 632], grandmaCane: [34, 40, 1452, 935], warrior: [1340, 25, 809, 685] };
 const timeText = seconds => `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
 $('best').textContent = timeText(best);
 function updateSoundButton() { $('sound').setAttribute('aria-pressed',String(soundOn)); $('sound').setAttribute('aria-label', soundOn ? 'Выключить звук' : 'Включить звук'); $('sound').title = soundOn ? 'Выключить звук' : 'Включить звук'; }
 updateSoundButton();
 function sound(type) {
   if (!soundOn) return;
   try {
     audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
     if (audioContext.state === 'suspended') audioContext.resume();
     const osc = audioContext.createOscillator(), gain = audioContext.createGain(), now = audioContext.currentTime;
     osc.connect(gain); gain.connect(audioContext.destination); osc.type = 'sine';
     const frequency = type === 'whistle' ? 1150 : type === 'jump' ? 310 : 230;
     osc.frequency.setValueAtTime(frequency, now);
     osc.frequency.exponentialRampToValueAtTime(type === 'whistle' ? 1950 : type === 'jump' ? 490 : 90, now + .19);
     gain.gain.setValueAtTime(0, now); gain.gain.linearRampToValueAtTime(.045, now + .025); gain.gain.exponentialRampToValueAtTime(.001, now + .28);
     osc.start(now); osc.stop(now + .3);
   } catch (_) { /* Sound is optional. */ }
 }
 function start() {
   if (isPhonePortrait()) return;
   if (game.state.phase === 'paused') { game.togglePause(); sync(); return; }
   game = createGame(Math.random,difficulty); clearInput(); game.start(); visualAltitude = game.state.altitude; sync();
 }
 function whistle() { if (game.whistle(getInput())) sound('whistle'); }
 function syncWhistle() {
   const s = game.state, p = s.player;
   const jumping = p.jump > 0 || p.vy !== 0, ducking = p.duck || getInput().down;
   const unavailable = s.phase === 'paused' || (s.phase === 'playing' && !game.canWhistle(getInput()));
   $('whistle-button').disabled = unavailable;
   $('mobile-whistle').disabled = unavailable || s.phase !== 'playing';
   $('mobile-whistle-hint').textContent = jumping ? 'В прыжке нельзя' : ducking ? 'Выпрямись' : '';
   $('mobile-whistle-hint').hidden = !(jumping || ducking);
   $('whistle-hint').textContent = jumping ? 'Недоступен в прыжке' : ducking ? 'Сначала выпрямись' : s.phase === 'paused' ? 'Игра на паузе' : s.cooldown > 0 ? 'Набирает воздух' : 'Поднять воинов выше';
 }
 function action(name) {
   if (isPhonePortrait()) return;
   if (name === 'whistle') { if (['ready','over'].includes(game.state.phase)) start(); else whistle(); }
   else if (name === 'jump' && game.jump()) sound('jump');
 }
 function pause() { game.togglePause(); clearInput(); sync(); }
 $('play').addEventListener('click', start);
 $('pause').addEventListener('click', pause);
 document.querySelectorAll('[data-difficulty]').forEach(button => {
   button.addEventListener('click', () => {
     if (!['ready','over'].includes(game.state.phase)) return;
     difficulty = button.dataset.difficulty;
     game = createGame(Math.random,difficulty); clearInput(); visualAltitude = 2.3;
     best = loadBest(); $('best').textContent = timeText(best);
     try { localStorage.setItem('solovey-difficulty',difficulty); } catch (_) {}
     sync();
     $('play').focus({preventScroll:true});
   });
 });
 $('sound').addEventListener('click', () => { soundOn = !soundOn; updateSoundButton(); try { localStorage.setItem('solovey-sound', soundOn ? 'on' : 'off'); } catch (_) {} });
 function showHelp() {
   helpPaused = game.state.phase === 'playing';
   if (helpPaused) { game.togglePause(); clearInput(); }
   sync(); $('rules').showModal();
 }
 $('help').addEventListener('click', showHelp);
 $('close-help').addEventListener('click', () => $('rules').close());
 $('understood').addEventListener('click', () => $('rules').close());
 $('rules').addEventListener('close', () => { if (helpPaused && game.state.phase === 'paused') game.togglePause(); helpPaused = false; sync(); });
 const keyNames = { ArrowLeft:'left', ArrowRight:'right', ArrowDown:'down' };
 document.addEventListener('keydown', e => {
   if ($('rules').open || isPhonePortrait()) return;
   // Outside active play, Space can still activate a focused button.
   if (e.code === 'Space' && document.activeElement?.tagName === 'BUTTON' && game.state.phase !== 'playing') return;
   if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space','Escape','KeyP'].includes(e.code)) e.preventDefault();
   if (keyNames[e.code]) keys[keyNames[e.code]] = true;
   if (e.repeat) return;
   if (e.code === 'Space') action('whistle');
   if (e.code === 'ArrowUp') action('jump');
   if (e.code === 'Escape' || e.code === 'KeyP') pause();
 });
 document.addEventListener('keyup', e => { if (keyNames[e.code]) keys[keyNames[e.code]] = false; });
 document.addEventListener('touchend', event => {
   if (event.target.closest?.('[data-action], #joystick')) event.preventDefault();
 }, { passive: false });
 window.addEventListener('blur', () => { clearInput(); if (game.state.phase === 'playing') pause(); });
 document.addEventListener('visibilitychange', () => { if (document.hidden && game.state.phase === 'playing') pause(); });
 document.querySelectorAll('[data-action]').forEach(button => {
   const name = button.dataset.action;
   button.addEventListener('pointerdown', e => {
     e.preventDefault(); button.setPointerCapture(e.pointerId); button.classList.add('active');
     if (['left','right','down'].includes(name)) keys[name] = true; else action(name);
   });
   const release = () => { button.classList.remove('active'); if (['left','right','down'].includes(name)) keys[name] = false; };
   button.addEventListener('pointerup', release); button.addEventListener('pointercancel', release); button.addEventListener('lostpointercapture', release);
   button.addEventListener('click', e => { if (e.detail === 0) action(name); });
 });
 const joystickElement = $('joystick');
 function stickPosition(e) {
   const rect = joystickElement.getBoundingClientRect();
   return [e.pointerId,e.clientX-rect.left-rect.width/2,e.clientY-rect.top-rect.height/2,rect.width*.32];
 }
 joystickElement.addEventListener('pointerdown',e => {
   if (game.state.phase !== 'playing' || isPhonePortrait()) return;
   e.preventDefault();
   if (stick.begin(...stickPosition(e))) { joystickElement.setPointerCapture(e.pointerId); paintStick(); }
 });
 joystickElement.addEventListener('pointermove',e => {
   if (stick.move(...stickPosition(e))) { e.preventDefault(); paintStick(); }
 });
 const releaseStick = e => { if (stick.end(e.pointerId)) paintStick(); };
 joystickElement.addEventListener('pointerup',releaseStick);
 joystickElement.addEventListener('pointercancel',releaseStick);
 joystickElement.addEventListener('lostpointercapture',releaseStick);
 joystickElement.addEventListener('contextmenu',e => e.preventDefault());
 function sync() {
   const s = game.state, visible = s.phase !== 'playing';
   document.body.dataset.phase = s.phase;
   $('result-stats').hidden = s.phase !== 'over';
   $('joystick').setAttribute('aria-disabled',String(s.phase !== 'playing'));
   $('overlay').hidden = !visible; $('flight').hidden = s.phase === 'ready';
   $('pause').disabled = !['playing','paused'].includes(s.phase);
   $('pause').textContent = s.phase === 'paused' ? '▷' : 'Ⅱ';
   $('pause').setAttribute('aria-label', s.phase === 'paused' ? 'Продолжить игру' : 'Пауза');
   const settings = game.settings, locked = ['playing','paused'].includes(s.phase);
   document.querySelectorAll('[data-difficulty]').forEach(button => {
     button.disabled = locked; button.setAttribute('aria-pressed',String(button.dataset.difficulty === difficulty));
   });
   const number = value => value.toLocaleString('ru-RU',{maximumFractionDigits:1});
   $('difficulty-note').textContent = locked ? 'Можно изменить перед новым раундом' : 'Выбери перед началом игры';
   const runMultiplier = (settings.grandmaSpeed/CONFIG.grandmaBaseSpeed).toLocaleString('ru-RU',{maximumFractionDigits:2});
   $('difficulty-details').textContent = `Свист: ${number(settings.whistleHold)} с · Падение: ${number(1/settings.fallSpeed)} с на зону · Бабуля: ${runMultiplier}×`;
   $('hold-duration').textContent = $('rules-hold').textContent = `${number(settings.whistleHold)} с`;
   syncWhistle();
   if (s.phase === 'ready') {
     $('card-label').textContent = 'СВИСТ СИЛЬНЕЕ ВЕТРА'; $('card-title').innerHTML = 'Держи воинов<br>в облаках!';
     $('card-description').innerHTML = '<span class="start-rule">Не дай воинам упасть и не попадись Бабуле!</span><span class="start-rule">Свисти - чтобы поднять войнов</span><span class="start-rule">Прыгай - когда бабуля просто бежит</span><span class="start-rule">Пригнись - когда бабуля бежит на тебя киркой</span>';
     $('play').innerHTML = 'Начать игру <span>ПРОБЕЛ</span>';
     $('card-foot').textContent = mobileQuery.matches ? `${settings.label} · Свист слева, джойстик справа` : `${settings.label} уровень · Стрелки — уворачиваться`;
   } else if (s.phase === 'paused') {
     $('card-label').textContent = 'МОЖНО ВЫДОХНУТЬ'; $('card-title').innerHTML = 'Лес подождёт';
     $('card-description').textContent = 'Воины замерли в небе, Бабуля переводит дух. Продолжим?';
     $('play').innerHTML = 'Продолжить игру'; $('card-foot').textContent = 'Или нажми Esc';
   } else if (s.phase === 'over') {
     const caught = s.reason === 'caught';
     $('card-label').textContent = caught ? 'ОТ БАБУЛИ НЕ СПРЯТАТЬСЯ' : 'СВИСТА НЕ ХВАТИЛО';
     $('card-title').innerHTML = caught ? 'Попался Бабуле!' : 'Воины<br>приземлились!';
     $('card-description').textContent = caught ? (settings.id==='hard' ? 'Следи за движениями Бабули и её клюкой.' : 'Следи за подсказкой перед атакой.') : 'Свисти почаще, чтобы держать воинов выше.';
     $('result-dodges').textContent = String(s.dodges);
     $('result-time').textContent = timeText(s.time);
     $('play').innerHTML = 'Ещё раз <span>ПРОБЕЛ</span>';
     $('card-foot').textContent = s.time >= best && s.time > 0 ? 'Твой лучший результат. Вот это свист!' : `Личный рекорд: ${timeText(best)}`;
   }
 }
 function ellipse(x,y,rx,ry,color) { ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill(); }
 function path(points, fill, stroke, width=2) {
   ctx.beginPath(); points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p)); ctx.closePath();
   if(fill){ctx.fillStyle=fill;ctx.fill();} if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
 }
 function cloud(x,y,scale,opacity) {
   ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.globalAlpha=opacity;
   ellipse(0,0,65,14,'#f8f9df');ellipse(-31,-9,27,19,'#f8f9df');ellipse(6,-18,33,30,'#f8f9df');ellipse(40,-7,26,17,'#f8f9df');ctx.restore();
 }
 function tree(x,y,scale,flip=1) {
   ctx.save();ctx.translate(x,y);ctx.scale(scale*flip,scale);
   path([[-22,0],[-17,-151],[-52,-202],[-48,-217],[-10,-177],[-4,-260],[15,-265],[18,-191],[56,-232],[65,-219],[20,-160],[30,0]],'#665e3b','#4e5935',3);
   path([[-6,-12],[3,-134],[-2,-171],[10,-139],[12,-20]],'#8e7950');
   [[-53,-225,72,53],[-4,-286,83,61],[58,-256,72,48],[-72,-282,63,44],[8,-337,66,48],[78,-309,48,37]].forEach(([a,b,c,d],i)=>ellipse(a,b,c,d,i%2?'#5b7950':'#759157'));
   [[-52,-300,40,19],[10,-356,38,16],[63,-278,35,12]].forEach(v=>ellipse(...v,'#8da568'));
   ctx.restore();
 }
 function house(x,y,scale) {
   ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);
   path([[-51,0],[-51,-57],[49,-57],[49,0]],'#bd9a63','#8b8055');
   for(let i=0;i<5;i++){ctx.strokeStyle='#8f7951';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-51,-i*11);ctx.lineTo(49,-i*11);ctx.stroke();}
   path([[-66,-53],[-5,-104],[65,-52]],'#915c3b','#75533b',3);path([[-5,-104],[49,-63],[65,-52],[-5,-87],[-66,-53]],'#b47a48');
   ctx.fillStyle='#534e38';ctx.fillRect(21,-37,18,37);ctx.fillStyle='#e3d69a';ctx.fillRect(-28,-40,22,23);ctx.strokeStyle='#6b7251';ctx.strokeRect(-28,-40,22,23);ctx.beginPath();ctx.moveTo(-17,-40);ctx.lineTo(-17,-17);ctx.moveTo(-28,-29);ctx.lineTo(-6,-29);ctx.stroke();ctx.restore();
 }
 function background(t) {
   const sky=ctx.createLinearGradient(0,0,0,600);sky.addColorStop(0,'#9ec9d2');sky.addColorStop(.68,'#d4e4ce');sky.addColorStop(1,'#e8eac2');ctx.fillStyle=sky;ctx.fillRect(0,0,1200,720);
   ellipse(993,104,43,43,'#fff4c5');ellipse(993,104,55,55,'#fff4c51f');
   [[180,103,1.3,.6],[538,76,.72,.65],[902,214,1.35,.6],[330,276,1,.35],[1060,342,.8,.4]].forEach(([x,y,z,a],i)=>cloud(x+Math.sin(t*.08+i)*13,y,z,a));
   // Distant rolling hills, woodland, and a small village.
   ctx.beginPath();ctx.moveTo(0,476);ctx.bezierCurveTo(210,341,343,457,540,425);ctx.bezierCurveTo(720,360,800,399,1200,380);ctx.lineTo(1200,650);ctx.lineTo(0,650);ctx.closePath();ctx.fillStyle='#a9bf8d';ctx.fill();
   ctx.beginPath();ctx.moveTo(0,520);ctx.bezierCurveTo(240,459,453,512,650,465);ctx.bezierCurveTo(940,407,1044,492,1200,460);ctx.lineTo(1200,650);ctx.lineTo(0,650);ctx.closePath();ctx.fillStyle='#8da879';ctx.fill();
   for(let i=0;i<21;i++){const x=i*63,y=510+Math.sin(i*2.3)*15;path([[x-24,y],[x,y-80-(i%3)*13],[x+26,y]],i%2?'#809a73':'#91a77b');}
   house(395,535,.66);house(472,538,.43);house(1048,526,.72);
   ctx.beginPath();ctx.moveTo(0,558);ctx.bezierCurveTo(310,520,786,565,1200,533);ctx.lineTo(1200,720);ctx.lineTo(0,720);ctx.closePath();ctx.fillStyle='#9ab573';ctx.fill();
   ctx.beginPath();ctx.moveTo(0,625);ctx.bezierCurveTo(267,590,716,638,1200,591);ctx.lineTo(1200,670);ctx.bezierCurveTo(750,663,290,630,0,678);ctx.closePath();ctx.fillStyle='#d4c18b';ctx.fill();
   for(let i=0;i<43;i++){const x=(i*173+20)%1200,y=566+(i*37)%103;ctx.strokeStyle=i%2?'#769554':'#acc184';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x-4,y);ctx.lineTo(x-5,y-8);ctx.moveTo(x,y);ctx.lineTo(x+4,y-11);ctx.stroke();}
   tree(55,613,1.46);tree(1190,595,1.25,-1);
   // Small ground details.
   [[172,649],[1109,638],[950,665]].forEach(([x,y])=>{ctx.fillStyle='#e6d7a0';ctx.fillRect(x-2,y-10,4,11);ellipse(x,y-11,10,5,'#b46b48');ellipse(x-3,y-13,2,1,'#f7dfaf');});
 }
 function drawSprite(name,x,feet,height,flip=1,rotation=0) {
   const source = name === 'heroProne' ? proneHero : name === 'grandmaCane' ? caneGrandma : atlas;
   if (!source.complete || !source.naturalWidth) return;
   const [sx,sy,sw,sh]=sprite[name],width=height*sw/sh;
   ctx.save();ctx.translate(x,feet-height/2);ctx.rotate(rotation);ctx.scale(flip,1);
   const anchorX = name === 'grandmaCane' ? .64 : .5;
   ctx.drawImage(source,sx,sy,sw,sh,-width*anchorX,-height/2,width,height);ctx.restore();
 }
 function zones(altitude) {
   const active = altitude>2?'green':altitude>1?'yellow':'red';
   const list=[['green',88,266,'#9aef57','ВЫСОКО'],['yellow',272,416,'#ffda45','НИЖЕ'],['red',422,566,'#ff6557','ОПАСНО']];
   ctx.save();
   const [,activeTop,activeBottom,activeColor] = list.find(([id])=>id===active);
   ctx.beginPath();ctx.roundRect(66,activeTop,1074,activeBottom-activeTop,12);
   ctx.fillStyle=activeColor;ctx.globalAlpha=.1;ctx.fill();
   ctx.globalAlpha=1;ctx.fillStyle='#17352eeb';ctx.beginPath();ctx.roundRect(8,80,50,494,14);ctx.fill();
   list.forEach(([id,top,bottom,color,label])=>{
     const selected=active===id, width=selected?28:16;
     ctx.save();ctx.globalAlpha=selected?1:.32;ctx.fillStyle=color;
     if(selected){ctx.shadowColor=color;ctx.shadowBlur=13;}
     ctx.beginPath();ctx.roundRect(32-width/2,top,width,bottom-top,7);ctx.fill();
     ctx.restore();
     ctx.save();ctx.translate(32,(top+bottom)/2);ctx.rotate(-Math.PI/2);ctx.font='bold 12px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=selected?'#183327':'#f0f1d9';ctx.fillText(label,0,0);ctx.restore();
     if(selected){ctx.fillStyle='#fffbe0';ctx.strokeStyle='#17352e';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(65,(top+bottom)/2);ctx.lineTo(51,(top+bottom)/2-10);ctx.lineTo(51,(top+bottom)/2+10);ctx.closePath();ctx.fill();ctx.stroke();}
   });
   ctx.strokeStyle='#f7f5da55';ctx.lineWidth=1;ctx.setLineDash([5,12]);
   [269,419,569].forEach(y=>{ctx.beginPath();ctx.moveTo(55,y);ctx.lineTo(1140,y);ctx.stroke();});ctx.setLineDash([]);
   ctx.restore();
 }
 function foreground() {
   [[36,712,76,36],[106,716,59,25],[1149,716,92,33],[1201,673,54,38]].forEach(([x,y,a,b],i)=>{ellipse(x,y,a,b,i%2?'#4c7045':'#3f653e');});
   for(let i=0;i<11;i++){const x=90+i*98,y=681+(i%3)*7;ctx.strokeStyle='#63844e';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x-4,y-15,x-10,y-18);ctx.moveTo(x,y);ctx.quadraticCurveTo(x+2,y-16,x+11,y-21);ctx.stroke();if(i%3===0){ellipse(x+11,y-21,3,3,'#e1cf7d');}}
 }
 function render(t,dt) {
   const s=game.state, ready=s.phase==='ready', moving=s.phase==='playing';
   const sceneTime = ready ? t : s.time;
   background(sceneTime);zones(ready?2.3:s.altitude);
   const target=ready?2.3:s.altitude;visualAltitude+=(target-visualAltitude)*Math.min(1,dt*10);
   [300,610,915].forEach((x,i)=>{
     const bob=Math.sin(sceneTime*2+i*2)*7,y=569-visualAltitude*150+bob;
     ctx.save();ctx.strokeStyle='#f9f6d65a';ctx.lineWidth=2;
     for(let k=0;k<3;k++){ctx.beginPath();ctx.moveTo(x-29+k*26,y+31);ctx.quadraticCurveTo(x-40+k*26,y+65,x-30+k*26,y+86);ctx.stroke();}ctx.restore();
     drawSprite('warrior',x,y+56,113,i===1?-1:1,Math.sin(sceneTime*1.4+i)*.13);
   });
   const p=s.player, b=s.grandma, px=ready?840:p.x, jump=ready?0:p.jump;
   ellipse(px,632,p.duck?85:36-jump*.04,7,'#536e4145');
   const walk=moving&&(getInput().left||getInput().right)?Math.sin(sceneTime*17)*.04:Math.sin(sceneTime*2)*.008;
   if (p.duck) drawSprite('heroProne',px,CONFIG.floor,55,p.facing);
   else drawSprite('hero',px,CONFIG.floor-jump,ready?180:153,p.facing,walk);
   if(s.pulse>0){
     const progress=1-s.pulse/.7;ctx.strokeStyle=`rgba(249,247,202,${(1-progress)*.9})`;ctx.lineWidth=3;
     for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(px+p.facing*25,CONFIG.floor-jump-(p.duck?45:105),35+progress*180+i*22,-.7,.7);ctx.stroke();}
     ctx.fillStyle='#fff8ca';ctx.font='italic bold 18px Georgia';ctx.fillText('Фью-у!',px-26,CONFIG.floor-jump-165-progress*22);
   }
   if(ready) {
     drawSprite('grandma',180,CONFIG.floor,136,-1,.03);
     ctx.font='italic 15px Georgia';ctx.fillStyle='#466142';ctx.textAlign='center';ctx.fillText('Соловей',840,650);ctx.textAlign='left';
   } else if(b.stage==='running') {
     ellipse(b.x,632,40,7,'#536e413b');
     drawSprite(b.mode==='cane'?'grandmaCane':'grandma',b.x,CONFIG.floor+Math.sin(sceneTime*21)*3,129,b.dir===1?-1:1,Math.sin(sceneTime*19)*.04);
     if(moving){for(let i=0;i<3;i++)ellipse(b.x-b.dir*(45+i*15),625+Math.sin(sceneTime*7+i)*4,8+i*3,4,'#ddca9766');}
   }
   foreground();
   $('time').textContent=timeText(s.time);$('dodge-count').textContent=String(s.dodges);$('hold-time').textContent=s.hold>0?`${s.hold.toFixed(1)} с`:'Падают';
   const holdPercent = game.settings.whistleHold > 0 ? s.hold/game.settings.whistleHold*100 : 0;
   $('hold-bar').style.width=`${holdPercent}%`;$('flight').classList.toggle('falling',s.hold<=0);
   syncWhistle();
   $('flight-label').textContent=s.hold>0?'Сила свиста':'Пора свистеть!';
   const warn= game.settings.id!=='hard' && !ready && ['warning','running'].includes(b.stage) && s.phase==='playing';
   $('warning').hidden=!warn;
   if(warn){const message=`${b.dir===1?'Слева':'Справа'} Бабуля! ${b.mode==='run'?'Прыгай ↑':'Пригнись ↓'}`;if($('warning').textContent!==message)$('warning').textContent=message;$('warning').classList.toggle('cane',b.mode==='cane');}
   if(s.phase==='playing') $('scene-status').textContent=s.hold<=0?'Воины падают — жми пробел!':'Воины держатся в небе.';
   else if(s.phase==='paused') $('scene-status').textContent='Игра на паузе';
   else if(s.phase==='over') $('scene-status').textContent=s.reason==='caught'?'Бабуля поймала Соловья. Попробуй ещё!':'Воины на земле. Попробуй ещё!';
   else if(s.phase==='ready') $('scene-status').textContent='Три воина. Один свистун. Очень сердитая Бабуля.';
 }
 function frame(timestamp) {
   const dt=previous?Math.min((timestamp-previous)/1000,.1):0;previous=timestamp;
   const phase=game.state.phase;game.step(dt,getInput());
   if(phase!==game.state.phase){
     if(game.state.phase==='over'){
       sound('over');best=Math.max(best,game.state.time);$('best').textContent=timeText(best);
       try{localStorage.setItem(`solovey-best-${difficulty}`,String(best));}catch(_){}
     }
     sync();
   }
   render(timestamp/1000,dt);requestAnimationFrame(frame);
 }
 updateMobileLayout();requestAnimationFrame(frame);
})();
