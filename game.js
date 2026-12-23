'use strict';
const $=id=>document.getElementById(id),rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),pick=a=>a[Math.random()*a.length|0];
const {trs,mul}=GFX,draw=GFX.draw;
const newSave=()=>({lv:1,xp:0,money:500,gems:50,pts:0,stats:{melee:1,defense:1,sword:1,gun:1,fruit:1},fruit:-1,storage:[],seen:{},mastery:{},awake:{},gear:['Fists'],style:'Fists',sword:'',gun:'',acc:'',
race:'',raceV:1,team:'',sea:0,pos:[0,8],unlocked:['0:0'],quest:null,passes:[],codes:[],kills:0,bossKills:0,deaths:0,bounty:0,title:'Rookie',daily:0,streak:0,crew:{name:'',mates:[]},chests:{},xp2:0,spins:0,wins:0,dmg:0,best:0,
look:{skin:'#f1c29b',hair:'#2b1b12',hairStyle:1,shirt:'#d8433b',pants:'#27406b',eyes:'#20252b'},will:'#7a3cff',aura:'#ffd23f',set:{sfx:.7,music:.35,shake:1,blur:1,quality:1,dmg:1}});
const A={};let S=newSave(),user=null,running=false,paused=false,T=0,time=.3,weather='clear',weatherT=60;
const P={x:0,y:2,z:8,vy:0,ry:Math.PI,hp:100,en:100,jumps:0,act:'',actT:0,cd:{},form:0,will:false,aura:false,weapon:'melee',ammo:6,reload:0,combo:0,comboT:0,dashT:0,dx:0,dz:0,dead:false,inv:0,fly:false,walk:0,buff:0,sinceHit:9};
let cam={yaw:0,pitch:.38,dist:9,shake:0},ents=[],proj=[],fx=[],parts=[],texts=[],walls=[],chests=[],drops=[],boss=null,arena=null;
const input={x:0,y:0,jump:false,sprint:false,attack:false};
/* ---------- progression ---------- */
const need=l=>Math.floor(80+l*l*.9+l*25),maxHp=()=>Math.round((100+S.stats.defense*9+S.lv*4)*(S.race==='Tidefolk'?1.15:1)),maxEn=()=>100+S.lv;
const isl=()=>SEAS[S.sea].isl;
function power(kind){const st=S.stats[kind==='style'?'melee':kind]||1;let p=(8+st*1.6+S.lv*.5)*(S.race==='Human'?1.1:1)*(1+(S.raceV-1)*.08);if(P.will)p*=1.3;if(P.aura)p*=1.15;if(P.form>0||P.buff>0)p*=1.5;return p}
function gainXp(x){x*=(A.xpX||1)*(S.passes.includes('2x EXP')||S.xp2>0)?2:1;S.xp+=Math.round(x);let up=0;while(S.lv<2800&&S.xp>=need(S.lv)){S.xp-=need(S.lv);S.lv++;S.pts+=3;up++}
if(up){P.hp=maxHp();SFX.play('level');UI.toast('Level up! You are level '+S.lv);ring(P.x,P.y,P.z,[1,.85,.3],7)}}
const gainMoney=m=>S.money+=Math.round(m*(A.moneyX||1)*(S.passes.includes('2x Money')?2:1));
function gainMastery(k){if(!k)return;const m=S.mastery[k]||0;S.mastery[k]=Math.min(60000,m+(A.masteryX||1)*(S.passes.includes('2x Mastery')?2:1))}
const mLv=k=>Math.min(600,Math.floor(Math.sqrt((S.mastery[k]||0)*6)));
/* ---------- world ---------- */
function groundAt(x,z){for(const i of isl())if(Math.hypot(x-i.x,z-i.z)<i.r)return 2;return -1.1}
function props(i,idx){const out=[];let seed=idx*97+S.sea*31+7;const r=()=>(seed=(seed*16807)%2147483647)/2147483647;
for(let k=0;k<26;k++){const a=r()*Math.PI*2,d=i.r*(.42+r()*.5);out.push({x:i.x+Math.cos(a)*d,z:i.z+Math.sin(a)*d,s:.7+r()*.8,v:r(),a:r()*6})}return out}
let scenery=[];
function loadSea(n){S.sea=n;ents=[];proj=[];walls=[];tasks=[];drops=[];boss=null;arena=null;scenery=isl().map(props);
chests=isl().map((i,k)=>({x:i.x-i.r*.55,z:i.z+i.r*.3,id:n+':'+k}));
isl().forEach((i,k)=>{for(let e=0;e<6;e++)spawnFoe(i,k,false);spawnFoe(i,k,true)})}
function spawnFoe(i,k,isBoss){const a=rnd(0,6.28),d=isBoss?i.r*.7:rnd(10,i.r-6),lv=isBoss?i.lv+40:i.lv+(Math.random()*20|0),hp=Math.round((60+lv*14)*(isBoss?14:1));
const e={x:i.x+Math.cos(a)*d,z:i.z+Math.sin(a)*d,y:2,ry:rnd(0,6),hp,max:hp,lv,boss:isBoss,isl:k,name:isBoss?i.boss:i.foe,cd:rnd(1,3),hurt:0,walk:0,atk:0,stun:0,dead:0,
look:{skin:pick(['#f1c29b','#c98d63','#8d5a3b']),hair:pick(['#111','#5a3218','#ddd','#8a1f1f']),hairStyle:Math.random()*4|0,shirt:pick(['#4b5b73','#7a3d3d','#3d6b4f','#665278','#8b6b33']),pants:'#2c2c36',eyes:'#111'},scale:isBoss?2.1:1};
e.hx=e.x;e.hz=e.z;ents.push(e);return e}
const NPCS=()=>isl().flatMap((i,k)=>{const l=[{x:i.x+4,z:i.z-3,role:'quest',isl:k,name:'Quest Giver'}];
if(k===0)l.push({x:i.x-12,z:i.z+10,role:'gate',name:'⛵ Sea Teleporter'},{x:i.x+13,z:i.z-9,role:'ferry',name:'🏝️ Island Ferryman'},{x:i.x-7,z:i.z-4,role:'shop',name:'Merchant Mira'},{x:i.x+9,z:i.z+6,role:'gacha',name:'Fruit Broker'},{x:i.x-5,z:i.z+9,role:'trade',name:'Trader Oba'});return l});
/* ---------- effects ---------- */
function burst(x,y,z,c,n=14,sp=8,sz=.3,life=.6,g=10){for(let k=0;k<n&&parts.length<320;k++)parts.push({x,y,z,vx:rnd(-sp,sp),vy:rnd(-sp*.3,sp),vz:rnd(-sp,sp),c,s:sz*rnd(.5,1.4),t:life,l:life,g})}
const ring=(x,y,z,c,r,life=.55)=>fx.push({k:'ring',x,y:y+.1,z,c,r,t:life,l:life});
const crack=(x,z,r)=>fx.push({k:'crack',x,y:groundAt(x,z)+.04,z,r,t:2.5,l:2.5,a:rnd(0,6)});
const slash=(c,big=1)=>fx.push({k:'slash',c,big,t:.22,l:.22,side:P.combo%2?1:-1});
const shake=a=>cam.shake=Math.max(cam.shake,a*S.set.shake);
function floatText(x,y,z,txt,col){if(!S.set.dmg||texts.length>40)return;const d=document.createElement('div');d.className='float';d.textContent=txt;d.style.color=col;$('floats').appendChild(d);texts.push({d,x,y,z,t:.8})}
/* ---------- combat ---------- */
function hurt(e,dmg,opt={}){if(e.dead||(e.isl!==undefined&&safe(e.x,e.z)))return;const crit=A.crit||Math.random()<.12;dmg=A.oneHit?e.hp:Math.round(dmg*(A.dmgX||1)*(e.mark>0?1.35:1)*rnd(.9,1.1)*(crit?1.8:1));e.hp-=dmg;e.hurt=.18;e.stun=Math.max(e.stun,opt.stun||.15);S.dmg+=dmg;
P.combo++;P.comboT=2.5;S.best=Math.max(S.best,P.combo);floatText(e.x,e.y+2.4*e.scale,e.z,(crit?'CRIT ':'')+dmg,crit?'#ffd23f':'#fff');SFX.play(crit?'crit':'hit');burst(e.x,e.y+1.2,e.z,crit?[1,.85,.2]:[1,1,1],crit?14:6,6,.22,.35);
if(opt.kb&&!e.boss){const d=Math.hypot(e.x-P.x,e.z-P.z)||1;e.x+=(e.x-P.x)/d*opt.kb;e.z+=(e.z-P.z)/d*opt.kb}if(crit)shake(.25);if(e.hp<=0)kill(e)}
function kill(e){e.hp=0;e.dead=1;burst(e.x,e.y+1,e.z,[1,.9,.6],24,9,.35);ring(e.x,e.y,e.z,[1,1,1],4);
if(e.duel){S.wins++;S.bounty+=25000;SFX.play('win');if(!ents.some(o=>o.duel&&!o.dead)){arena=null;UI.victory('Duel won!','Bounty +25,000')}return}
if(e.raid){if(!ents.some(o=>o.raid&&!o.dead))raidWave();return}
gainXp(e.lv*(e.boss?90:11)+30);gainMoney(e.lv*(e.boss?150:14)+60);S.kills++;S.bounty+=e.boss?e.lv*100:e.lv*4;UI.killFeed('Defeated '+e.name);
const q=S.quest;if(q&&q.sea===S.sea&&q.isl===e.isl&&q.boss===e.boss){q.have++;if(q.have>=q.n){gainXp(q.xp);gainMoney(q.money);S.gems+=q.gems;S.quest=null;UI.victory('Quest complete','+'+q.xp+' EXP   +'+q.money+' money')}}
if(e.boss){S.bossKills++;S.gems+=40;boss=null;UI.victory(e.name+' defeated','+40 gems');dropFruit(e.x,e.z,rollFruit(1))}else if(A.dropAll||Math.random()<.04)dropFruit(e.x,e.z,rollFruit());
setTimeout(()=>{const k=ents.indexOf(e);if(k>=0){ents.splice(k,1);if(running)spawnFoe(isl()[e.isl],e.isl,e.boss)}},e.boss?60000:9000)}
function rollFruit(luck=0){if(A.luck)luck+=6;const w=[52,28,13,5.5,1.5].map((v,i)=>v*(1+luck*i*.5));let r=Math.random()*w.reduce((a,b)=>a+b),i=0;while(r>w[i])r-=w[i++];return pick(FRUITS.filter(f=>f.rar===i)).id}
function dropFruit(x,z,id){drops.push({x,z,id});SFX.play('spawn');UI.toast('A '+FRUITS[id].name+' Fruit appeared!')}
function safe(x,z){const i=isl()[0];return Math.hypot(x-i.x,z-i.z)<14}
function damagePlayer(d){if(P.dead||P.inv>0||A.god||safe(P.x,P.z))return;d*=100/(100+S.stats.defense*1.2);if(S.race==='Ironclad')d*=.8;if(P.will)d*=.75;P.hp-=Math.round(d);P.sinceHit=0;P.inv=.35;shake(.3);floatText(P.x,P.y+2.3,P.z,'-'+Math.round(d),'#ff6b6b');$('hurt').style.opacity=.7;setTimeout(()=>$('hurt').style.opacity=0,160);
if(P.hp<=0){P.hp=0;P.dead=true;P.act='die';P.actT=0;S.deaths++;S.bounty=Math.floor(S.bounty*.9);SFX.play('die');arena=null;ents=ents.filter(e=>!e.duel&&!e.raid);setTimeout(()=>UI.death(),1300)}}
function respawn(){const i=isl()[0];Object.assign(P,{x:i.x,y:2,z:i.z+8,vy:0,dead:false,hp:maxHp(),en:maxEn(),act:'spawn',actT:0,inv:3,form:0,buff:0,fly:false});ring(P.x,2,P.z,[.5,.8,1],6);SFX.play('teleport')}
function nearest(range){let b=null,bd=range;for(const e of ents){if(e.dead)continue;const d=Math.hypot(e.x-P.x,e.z-P.z);if(d<bd){bd=d;b=e}}return b}
function face(range){const e=nearest(range);P.ry=e?Math.atan2(e.x-P.x,e.z-P.z):Math.atan2(-Math.sin(cam.yaw),-Math.cos(cam.yaw));return e}
function area(x,z,r,dmg,opt){for(const e of ents)if(!e.dead&&Math.hypot(e.x-x,e.z-z)<r+e.scale*.5)hurt(e,dmg,opt)}
function setAct(a){P.act=a;P.actT=0}
function attack(){if(P.dead||(P.cd.a||0)>0)return;const w=P.weapon;face(w==='gun'?45:8);const fwd=[Math.sin(P.ry),Math.cos(P.ry)];
if(w==='gun'){const g=GEAR.find(g=>g[0]===S.gun);if(!g)return UI.toast('Buy a gun at the Merchant');if(P.reload>0)return;P.cd.a=.28;P.ammo--;setAct('shoot');SFX.play('gun');shake(.15);
proj.push({x:P.x+fwd[0],y:P.y+1.3,z:P.z+fwd[1],vx:fwd[0]*60,vz:fwd[1]*60,vy:0,t:.8,dmg:power('gun')*g[3],c:[1,.8,.3],s:.3,r:1.2});gainMastery(S.gun);if(P.ammo<=0){P.reload=1.4;setAct('reload');SFX.play('reload')}return}
const g=GEAR.find(g=>g[0]===(w==='sword'?S.sword:S.style));if(!g)return UI.toast('Buy a sword at the Merchant');
const n=(P.combo%4),fin=n===3;P.cd.a=fin?.55:.27;setAct(w==='sword'?'slash':fin?'kick':'punch');SFX.play(w==='sword'?'sword':fin?'kick':'punch');
const reach=w==='sword'?4:2.8,dm=power(w==='sword'?'sword':'style')*g[3]*(fin?1.8:1)*(P.form>0?1.2:1),gs=P.form>0?2:1;
if(w==='sword')slash(P.will?hex(S.will):[.9,.97,1],gs);const hx=P.x+fwd[0]*reach*.6*gs,hz=P.z+fwd[1]*reach*.6*gs;area(hx,hz,reach*.7*gs,dm,{kb:fin?3:.25,stun:fin?.6:.25});if(fin){ring(hx,P.y,hz,[1,1,1],3,.3);shake(.2)}gainMastery(w==='sword'?S.sword:S.style)}
function dash(flash){if(P.dead)return;const k=flash?'f':'d';if((P.cd[k]||0)>0&&!A.noCd)return;const cost=flash?18:8;if(P.en<cost)return;P.en-=cost;P.cd[k]=flash?3:1;
let dx,dz;if(Math.hypot(input.x,input.y)>.2){const s=Math.sin(cam.yaw),c=Math.cos(cam.yaw);dx=input.x*c+input.y*s;dz=-input.x*s+input.y*c}else{dx=Math.sin(P.ry);dz=Math.cos(P.ry)}const l=Math.hypot(dx,dz);dx/=l;dz/=l;P.ry=Math.atan2(dx,dz);
if(flash){burst(P.x,P.y+1,P.z,[.7,.9,1],18,5);P.x+=dx*14;P.z+=dz*14;burst(P.x,P.y+1,P.z,[.7,.9,1],18,5);ring(P.x,P.y,P.z,[.7,.9,1],3);SFX.play('teleport');setAct('blink')}
else{P.dashT=.2;P.dx=dx*38;P.dz=dz*38;setAct('dash');SFX.play('dash')}P.inv=.25;if(S.set.blur){$('blur').style.opacity=1;setTimeout(()=>$('blur').style.opacity=0,220)}}
function jump(){if(P.dead)return;if(P.fly){P.vy=9;return}const max=A.infJump?1e9:S.race==='Skyborn'?3:2,water=groundAt(P.x,P.z)<0&&P.y<0;if(water){P.vy=11;P.jumps=1;SFX.play('splash');return}
if(P.jumps<max){P.vy=(S.race==='Skyborn'?14:12)*(A.superJump?2:1);P.jumps++;SFX.play('jump');if(P.jumps>1){setAct('flip');ring(P.x,P.y,P.z,[1,1,1],2.2,.3)}}}
function toggleFly(){const f=FRUITS[S.fruit];if(!(f&&f.fly||A.freeFly))return UI.toast('This needs a flying fruit');P.fly=!P.fly;P.vy=P.fly?6:0;UI.toast(P.fly?'Flight on: hold Jump to rise':'Flight off')}
function toggleWill(k){P[k]=!P[k];if(P[k]){setAct('power');SFX.play('will');const c=hex(k==='will'?S.will:S.aura);ring(P.x,P.y,P.z,c,6,.7);burst(P.x,P.y+1,P.z,c,30,7,.3,.8,-4);shake(.3)}}
/* ---------- modes ---------- */
function duel(n){respawnAt(0);const i=isl()[0];P.x=i.x;P.z=i.z+40+i.r;P.y=12;arena={x:P.x,z:P.z,t:'duel'};P.y=2;for(let k=0;k<n;k++){const e=spawnFoe(i,0,false);Object.assign(e,{x:P.x+k*4-2,z:P.z-12,duel:1,name:pick(['Rival Kai','Rival Nyx','Rival Bo','Rival Sera']),lv:S.lv,hp:200+maxHp()*2,max:200+maxHp()*2,scale:1.1});delete e.isl}UI.toast(n+'v'+n+' duel started')}
function respawnAt(k){const i=isl()[k];P.x=i.x;P.z=i.z+8;P.y=2;P.vy=0}
let wave=0;function raid(){const k=S.sea===1?4:2;respawnAt(k);wave=0;arena={t:'raid',k};raidWave()}
function raidWave(){ents=ents.filter(e=>!e.raid);wave++;if(wave>4){arena=null;const f=FRUITS[S.fruit];if(f)S.awake[f.name]=Math.min(5,(S.awake[f.name]||0)+1);S.gems+=100;gainMoney(S.lv*500);SFX.play('awaken');ring(P.x,P.y,P.z,f?f.c:[1,1,1],14,1.2);burst(P.x,P.y+2,P.z,[1,.9,.5],80,16,.5,1.2);return UI.victory('Raid cleared',f?f.name+' awakening '+S.awake[f.name]+'/5':'+100 gems')}
const k=arena.k,i=isl()[k];for(let n=0;n<3+wave;n++){const e=spawnFoe(i,k,false);Object.assign(e,{raid:1,name:'Raid Wave '+wave,lv:S.lv});e.hp=e.max=Math.round(60+S.lv*12*(1+wave*.25));delete e.isl}UI.toast('Raid wave '+wave+' of 4')}
/* ---------- update ---------- */
function update(dt){T+=dt;time=(time+dt/480)%1;if(!A.lockWeather&&(weatherT-=dt)<0){weatherT=rnd(60,130);weather=pick(['clear','clear','clear','rain','fog','storm']);UI.toast('Weather: '+weather)}
for(const k in P.cd)P.cd[k]=A.noCd?0:Math.max(0,P.cd[k]-dt);runTasks(dt);if(A.infEn)P.en=maxEn();if(A.god)P.hp=maxHp();if(A.lockTime!==undefined)time=A.lockTime;if(A.infAmmo){P.ammo=6;P.reload=0}P.actT+=dt;P.inv-=dt;P.sinceHit+=dt;S.xp2=Math.max(0,S.xp2-dt);if((P.comboT-=dt)<0)P.combo=0;
if(P.reload>0&&(P.reload-=dt)<=0)P.ammo=6;if(P.form>0&&!A.longForm)P.form-=dt;if(P.buff>0)P.buff-=dt;
if(P.will){P.en-=3*dt}if(P.aura){P.en-=2*dt}if(P.en<=0){P.will=P.aura=false;P.en=0}P.en=Math.min(maxEn(),P.en+(P.will||P.aura?4:11)*dt);
if(!P.dead){if(P.sinceHit>5)P.hp=Math.min(maxHp(),P.hp+maxHp()*.05*dt);
const water=groundAt(P.x,P.z)<0,swim=water&&P.y<=-.5&&!P.fly,mag=Math.min(1,Math.hypot(input.x,input.y));let sp=(input.sprint||mag>.93?15:8)*(S.race==='Beastkin'?1.2:1);
if(swim)sp=S.race==='Tidefolk'?12:6*(S.passes.includes('Fast Boat')?2:1);if(P.fly)sp=22;sp*=A.speedX||1;P.sp=mag*sp;
if(P.dashT>0){P.dashT-=dt;P.x+=P.dx*dt;P.z+=P.dz*dt;if(Math.random()<.8)burst(P.x,P.y+1,P.z,[.8,.9,1],1,1,.5,.25,0)}
else if(mag>.1){const s=Math.sin(cam.yaw),c=Math.cos(cam.yaw),dx=input.x*c+input.y*s,dz=-input.x*s+input.y*c,l=Math.hypot(dx,dz);P.x+=dx/l*sp*mag*dt;P.z+=dz/l*sp*mag*dt;P.ry=Math.atan2(dx,dz);P.walk+=dt*sp*mag*.9}
if(P.fly){P.vy=input.jump?9:P.vy*.9;P.y=clamp(P.y+P.vy*dt,groundAt(P.x,P.z)+.2,45);P.en-=4*dt;if(P.en<=1)P.fly=false}
else{P.vy-=32*(A.moon?.3:1)*dt;P.y+=P.vy*dt;const g=groundAt(P.x,P.z);if(P.y<=g){if(P.vy<-9){SFX.play(g<0?'splash':'land');if(g>0){setAct('land');ring(P.x,g,P.z,[.9,.85,.7],2.5,.3)}}P.y=g;P.vy=0;P.jumps=0}
if(!A.waterWalk&&water&&P.y<0&&FRUITS[S.fruit]&&S.race!=='Tidefolk'){P.hp-=maxHp()*.02*dt;if(P.hp<1)P.hp=1}}
P.x=clamp(P.x,-240,240);P.z=clamp(P.z,-240,240);if(input.attack||A.autoAttack&&nearest(6))attack();if(A.waterWalk&&P.y<0&&P.vy<=0){P.y=0;P.vy=0;P.jumps=0}if(A.regen)P.hp=Math.min(maxHp(),P.hp+maxHp()*.2*dt)}
isl().forEach((i,k)=>{if(Math.hypot(P.x-i.x,P.z-i.z)<i.r){const id=S.sea+':'+k;if(!S.unlocked.includes(id)){S.unlocked.push(id);UI.victory('Island discovered',i.n);gainXp(i.lv*5)}}});
if(boss&&(boss.dead||Math.hypot(boss.x-P.x,boss.z-P.z)>35))boss=null;
for(const e of ents){if(e.dead){e.dead+=dt;continue}e.hurt-=dt;e.stun-=dt;if(A.freezeAll)e.stun=.2;e.cd-=dt;e.atk-=dt;const dx=P.x-e.x,dz=P.z-e.z,d=Math.hypot(dx,dz);if(d>70)continue;
if(e.boss&&d<24&&!boss){boss=e;UI.banner(e.name+'  Lv.'+e.lv,'#ff5b6e');SFX.play('beast')}
const chase=!A.invisible&&!A.peace&&!P.dead&&d<(e.boss?26:e.duel||e.raid?90:13)&&!safe(P.x,P.z);let tx=chase?P.x:e.hx,tz=chase?P.z:e.hz;const td=Math.hypot(tx-e.x,tz-e.z);
e.moving=false;if(e.stun<=0&&td>(chase?2*e.scale:1)){const sp=(e.boss?6:5)*(e.slow>0?.4:1)*dt;e.x+=(tx-e.x)/td*sp;e.z+=(tz-e.z)/td*sp;e.ry=Math.atan2(tx-e.x,tz-e.z);e.walk+=dt*6;e.moving=true}
e.y=Math.max(groundAt(e.x,e.z),-.8)+(e.air>0?3.5*Math.min(1,e.air*2):0);
if(chase&&e.stun<=0&&e.cd<=0){e.ry=Math.atan2(dx,dz);const dm=(6+e.lv*(e.boss?.9:.45))*(e.weak>0?.5:1);
if(e.boss&&Math.random()<.4){e.cd=3.5;e.atk=.9;const x=P.x,z=P.z;ring(x,groundAt(x,z),z,[1,.2,.2],6,.9);setTimeout(()=>{if(e.dead||!running||paused)return;fx.push({k:'dome',c:[1,.35,.2],x,y:2,z,r:6,t:.4,l:.4});burst(x,2.5,z,[1,.5,.2],35,12,.5);crack(x,z,5);SFX.play('boom');shake(.6);if(Math.hypot(P.x-x,P.z-z)<6)damagePlayer(dm*1.6)},900)}
else if(d<3*e.scale&&Math.abs(P.y-e.y)<3){e.cd=1.4;e.atk=.35;damagePlayer(dm);SFX.play('punch')}
else if((e.boss||e.duel)&&d<28){e.cd=2;e.atk=.35;proj.push({x:e.x,y:e.y+1.4,z:e.z,vx:dx/d*24,vy:(P.y+1-e.y-1.4)/d*24,vz:dz/d*24,t:2,dmg:dm,c:[1,.3,.3],s:.9,r:1.4,foe:1});SFX.play('fire')}}}
for(const p of proj){p.t-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(Math.random()<.6&&parts.length<320)burst(p.x,p.y,p.z,p.c,1,1,p.s*.35,.25,0);
let hit=p.fall&&p.y<=groundAt(p.x,p.z)+.3;if(p.foe){if(Math.hypot(p.x-P.x,p.y-P.y-1,p.z-P.z)<p.r){damagePlayer(p.dmg);p.t=0}}else if(!p.fall)for(const e of ents)if(!e.dead&&Math.hypot(p.x-e.x,p.z-e.z)<p.r+e.scale*.5&&Math.abs(p.y-e.y-1)<3*e.scale){hit=true;if(!p.boom){hurt(e,p.dmg);p.t=0}break}
if(hit&&p.t>0){p.t=0;if(p.boom){area(p.x,p.z,p.r+1,p.dmg,{kb:2});fx.push({k:'dome',c:p.c,x:p.x,y:p.y,z:p.z,r:p.r+1,t:.3,l:.3});burst(p.x,p.y,p.z,p.c,18,10,.45);if(p.fall){crack(p.x,p.z,2.5);shake(.25);SFX.play('boom')}}}}
proj=proj.filter(p=>p.t>0);walls=walls.filter(w=>(w.t-=dt)>0);fx=fx.filter(f=>(f.t-=dt)>0);
for(const q of parts){q.t-=dt;q.vy-=q.g*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt}parts=parts.filter(q=>q.t>0);
for(const d of [...drops])if(A.magnet||Math.hypot(d.x-P.x,d.z-P.z)<2.5){drops.splice(drops.indexOf(d),1);UI.got(d.id)}
for(const c of chests)if(Date.now()>(S.chests[c.id]||0)&&(A.autoChest)||Date.now()>(S.chests[c.id]||0)&&Math.hypot(c.x-P.x,c.z-P.z)<2.5){S.chests[c.id]=Date.now()+6e5;const m=500+isl()[+c.id.split(':')[1]].lv*30;gainMoney(m);S.gems+=5;SFX.play('coin');UI.toast('Chest: +'+m+' money, +5 gems');burst(c.x,3,c.z,[1,.8,.2],30)}
if(weather==='storm'&&Math.random()<dt*.3){$('flash').style.opacity=.6;setTimeout(()=>$('flash').style.opacity=0,90);SFX.play('boom')}
if((P.act==='power'||P.act==='transform')&&Math.random()<.5)burst(P.x+rnd(-2,2),P.y,P.z+rnd(-2,2),[1,.9,.6],1,.5,.2,.7,-14);
SFX.music(boss?'boss':ents.some(e=>!e.dead&&Math.hypot(e.x-P.x,e.z-P.z)<12)?'battle':'island')}
/* ---------- characters ---------- */
const WHITE=[1,1,1],DARK=[.12,.12,.15];
/* jointed figure with smooth rounded limbs; a = pose angles */
function figure(x,y,z,ry,sc,look,a,o={}){const tint=o.flash?c=>[1,.45,.45]:c=>o.tint?c.map((v,i)=>v*.35+o.tint[i]*.65):c;
const skin=tint(hex(look.skin)),shirt=tint(hex(look.shirt)),pants=tint(hex(look.pants)),hair=tint(hex(look.hair));
const root=mul(trs(x,y,z,ry),[sc,0,0,0,0,sc,0,0,0,0,sc,0,0,0,0,1]),body=mul(root,trs(0,1+(a.bob||0),0,0,a.lean||0,a.roll||0));
const at=(m,px,py,pz,rx=0,rz=0,yy=0)=>mul(m,trs(px,py,pz,yy,rx,rz)),part=(k,m,px,py,pz,w,h,d,c,e)=>draw(k,at(m,px,py,pz),w,h,d,c,e);
part('limb',body,0,.42,0,.78,.95,.52,shirt);part('ball',body,0,.66,0,.92,.5,.56,shirt);part('cyl',body,0,.02,0,.66,.16,.48,DARK);part('ball',body,0,.04,.23,.16,.13,.08,[1,.8,.25],.5);
const head=at(body,0,1.22,0,a.nod||0);part('cyl',head,0,-.27,0,.22,.2,.22,skin);part('ball',head,0,.06,0,.66,.7,.64,skin);
for(const s of [-1,1]){part('ball',head,s*.13,.09,.29,.13,.15,.07,WHITE,.6);part('ball',head,s*.13,.085,.325,.075,.1,.04,hex(look.eyes),.3);part('box',head,s*.13,.21,.3,.17,.035,.05,hair);part('ball',head,s*.33,.04,0,.1,.18,.12,skin)}
part('box',head,0,-.14,.3,.14,.028,.03,[.5,.2,.2]);part('ball',head,0,-.01,.32,.07,.09,.08,skin);
if(look.hairStyle){part('ball',head,0,.22,-.05,.74,.55,.72,hair);
if(look.hairStyle===1)for(let k=0;k<7;k++){const an=k/7*6.28;draw('cone',at(head,Math.sin(an)*.22,.43,Math.cos(an)*.2-.06,Math.cos(an)*.7,-Math.sin(an)*.7),.22,.34,.22,hair)}
if(look.hairStyle===2)part('limb',head,0,-.18,-.3,.62,.86,.26,hair);
if(look.hairStyle===3){part('ball',head,0,.36,-.36,.3,.3,.3,hair);draw('limb',at(head,0,0,-.5,.4),.2,.6,.2,hair)}}
for(const s of [-1,1]){const L=s<0,sh=at(body,s*.52,.74,0,L?a.al||0:a.ar||0,s*(a.spread??.12));part('ball',sh,0,0,0,.3,.3,.3,shirt);part('limb',sh,0,-.22,0,.25,.5,.25,shirt);
const el=at(sh,0,-.44,0,L?a.el||-.15:a.er||-.15);part('limb',el,0,-.2,0,.21,.46,.21,skin);const gl=o.will?tint(o.will):skin;part('ball',el,0,-.46,0,.26,.28,.26,o.will?gl:skin,o.will?.8:0);
if(!L&&o.weapon==='sword'){const sw=at(el,0,-.46,.05,1.45);part('cyl',sw,0,.02,0,.09,.36,.09,DARK);part('box',sw,0,-.18,0,.34,.07,.12,[1,.75,.2]);part('box',sw,0,-.92,0,.1,1.42,.035,o.will||o.blade||[.85,.9,1],o.will?.9:.35);draw('cone',at(sw,0,-1.74,0,Math.PI),.1,.24,.04,o.will||o.blade||[.85,.9,1],.35)}
if(!L&&o.weapon==='gun'){const g=at(el,0,-.5,.08,1.55);part('cyl',g,0,-.34,.04,.11,.55,.11,DARK);part('box',g,0,0,0,.12,.25,.16,[.45,.25,.12])}
const hip=at(body,s*.2,0,0,L?a.ll||0:a.lr||0);part('limb',hip,0,-.24,0,.33,.56,.34,pants);const kn=at(hip,0,-.48,0,L?a.kl||0:a.kr||0);part('limb',kn,0,-.22,0,.27,.52,.28,pants);part('ball',kn,0,-.47,.08,.32,.22,.48,DARK)}
if(o.acc==='Dune Cape'||o.acc==='Captain Coat'){const c=o.acc==='Dune Cape'?[.85,.65,.25]:[.1,.16,.4],cp=at(body,0,.82,-.3,.15+(a.cape||0));part('box',cp,0,-.62,0,.92,1.3,.07,tint(c));part('box',cp,0,-.02,.05,1.02,.14,.16,[1,.8,.25],.3)}
if(o.acc==='Horned Helm')for(const s of [-1,1])draw('cone',at(head,s*.34,.36,0,0,-s*.8),.18,.55,.18,[.95,.92,.82]);
if(o.acc==='Halo')draw('ring',at(head,0,.72,0),.85,1.4,.85,[1,.9,.35],1);
return{body,head,at,part}}
function creature(form,f){const c=f.c,dk=c.map(v=>v*.55),lt=c.map(v=>v*.4+.6),m=mul(trs(P.x,P.y,P.z,P.ry),[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),sw=Math.sin(P.walk)*.6*(P.sp>1?1:0),bite=P.act==='punch'||P.act==='kick'||P.act==='cast'?Math.sin(Math.min(1,P.actT*4)*3.14)*.5:0;
const at=(p,x,y,z,rx=0,rz=0,ry=0)=>mul(p,trs(x,y,z,ry,rx,rz)),d=(k,p,x,y,z,w,h,l,col,e)=>draw(k,at(p,x,y,z),w,h,l,col,e);
const eyes=(h,y,z,s)=>{for(const i of [-1,1])d('ball',h,i*s,y,z,.2,.14,.1,[1,.95,.3],1)};
const legs=(w,l,h,t)=>[[-1,1],[1,1],[-1,-1],[1,-1]].forEach(([i,j])=>{const p=at(m,i*w,h,j*l,sw*i*j);d('limb',p,0,-h/2,0,t,h,t,c);d('ball',p,0,-h+.12,.14,t*1.2,.3,t*1.5,dk)});
if(form==='dragon'){const wv=k=>Math.sin(T*3-k*.55)*.55;for(let k=0;k<14;k++){const s=1.9-k*.11;d('ball',m,wv(k),3+Math.sin(T*2-k*.6)*.4,1.5-k*.85,s,s,1.5,k%2?c:dk);draw('cone',at(m,wv(k),3+Math.sin(T*2-k*.6)*.4+s*.55,1.5-k*.85,-.4),.25,s*.55,.25,[1,.75,.2],.4)}
const h=at(m,wv(0),3.9,2.8,-.1);d('ball',h,0,0,0,1.7,1.5,2,c);d('limb',h,0,-.1,1.1,1.1,.8,1.1,c);d('box',h,0,-.6-bite,.9,.9,.25,1.5,lt);eyes(h,.35,.85,.5);for(const i of [-1,1]){draw('cone',at(h,i*.55,.95,-.5,-.9,-i*.3),.3,1.5,.3,[.95,.9,.75]);draw('limb',at(h,i*.8,-.2,1.3,.3,i*1.3),.07,1.6,.07,[1,.85,.4],.6);
const w=at(m,i*1,3.6,0,0,i*(Math.sin(T*5)*.45+.1));d('box',w,i*2,0,0,3.6,.1,1.6,dk);for(let k=0;k<3;k++)draw('cone',at(w,i*(1.2+k*1.2),0,-1,-1.57),.8,1.2,.08,c)}return}
if(form==='wings'){figure(P.x,P.y,P.z,P.ry,1.15,S.look,pose(),{tint:c});for(const i of [-1,1]){const w=at(m,i*.5,2.1,-.35,0,i*(Math.sin(T*6)*.5+.25));for(let k=0;k<7;k++)draw('limb',at(w,i*(.45+k*.42),-k*.07,-.05*k,0,i*.25,0),.3,1.7-k*.12,.09,k%2?c:lt,.55)}for(let k=0;k<5;k++)draw('limb',at(m,(k-2)*.22,.7,-.8-Math.abs(k-2)*-.1,1.1,(k-2)*.2),.14,1.7,.14,c,.7);return}
if(form==='giant'){const gm=figure(P.x,P.y,P.z,P.ry,2.8,S.look,pose(),{tint:c});gm.part('ball',gm.body,0,.3,.15,1,.85,.7,c,.2);draw('ring',gm.at(gm.head,0,.1,-.4,1.57),1.8,2,1.8,[1,.85,.3],1);for(let k=0;k<12;k++){const an=k/12*6.28+T;gm.part('ball',gm.body,Math.cos(an)*.55,.75+Math.sin(an)*.55,.2,.13,.13,.13,[.5,.25,.1])}return}
if(form==='yeti'){const gm=figure(P.x,P.y,P.z,P.ry,2.2,{...S.look,skin:'#8fb4d8',hair:'#ffffff',shirt:'#eef7ff',pants:'#dcecfb',eyes:'#1a4fff',hairStyle:2},pose(),{});for(const s of [-1,1]){draw('cone',gm.at(gm.head,s*.3,.45,0,0,-s*.6),.16,.45,.16,[.45,.55,.7]);gm.part('ball',gm.body,s*.6,.8,0,.6,.5,.6,WHITE);draw('cone',gm.at(gm.head,s*.09,-.22,.32,Math.PI),.07,.14,.07,WHITE,.4)}gm.part('ball',gm.body,0,.55,.1,1,.75,.7,WHITE);return}
if(form==='rex'){d('ball',m,0,2.6,-.2,2,2.2,3,c);d('ball',m,0,2.2,.3,1.7,1.6,2.2,lt);for(let k=0;k<6;k++)draw('ball',at(m,Math.sin(T*3-k*.5)*.25*k/3,2.5-k*.25,-1.6-k*.6),1.4-k*.2,1.3-k*.19,1.2,k%2?c:dk);
const h=at(m,0,4.1,1.8,bite*.6);d('limb',m,0,3.5,1.2,1.2,1.7,1.3,c);d('ball',h,0,0,0,1.4,1.3,1.6,c);d('box',h,0,0,.9,1,.7,1.3,c);d('box',h,0,-.55-bite,.7,.85,.28,1.4,dk);for(let k=0;k<5;k++)for(const i of [-1,1])draw('cone',at(h,i*.38,-.42,.4+k*.26,Math.PI),.12,.28,.12,WHITE,.4);eyes(h,.35,.6,.52);
for(const i of [-1,1]){const l=at(m,i*.85,2.3,-.3,sw*i);d('limb',l,0,-.7,0,.8,1.6,1,c);d('limb',l,0,-1.7,.2,.5,1.2,.6,dk);d('box',l,0,-2.2,.55,.75,.28,1.1,dk);draw('limb',at(m,i*.8,2.9,1.2,-.9+bite),.25,.9,.25,c)}return}
const big=form==='mammoth'?1.6:form==='fox'?1.15:1.3,q=mul(m,[big,0,0,0,0,big,0,0,0,0,big,0,0,0,0,1]),mm=m;const p=(k,x,y,z,w,h,l,col,e)=>d(k,q,x,y,z,w,h,l,col,e);
legs(.55*big,.95*big,1.3*big,.45*big);p('ball',0,1.8,0,1.55,1.45,2.9,c);p('ball',0,1.55,.1,1.25,1.1,2.4,lt);p('ball',0,2,.95,1.5,1.5,1.3,c);
const h=at(q,0,2.55,1.85,bite*.5);d('ball',h,0,0,0,1.2,1.1,1.15,c);eyes(h,.15,.54,.27);
if(form==='mammoth'){d('ball',q,0,2.5,.2,1.6,1.3,1.8,dk);for(let k=0;k<6;k++)d('ball',h,0,-.3-k*.28,.6+Math.sin(k*.5)*.3+bite,.5-k*.05,.45,.5-k*.05,c);for(const i of [-1,1]){d('ball',h,i*.75,0,-.15,.35,1.2,.9,dk);for(let k=0;k<6;k++)draw('cone',at(h,i*.42,-.55-Math.sin(k*.5)*.2,.55+k*.22,1.2+k*.22),.22-k*.025,.42,.22-k*.025,[1,.96,.85],.3)}}
else{d('limb',h,0,-.18,.62,.6,.5,.6,lt);d('ball',h,0,-.05,.93,.18,.15,.12,DARK);d('box',h,0,-.48-bite*.6,.45,.5,.14,.65,dk);for(const i of [-1,1]){draw('cone',at(h,i*.4,.65,0,0,-i*.3),.42,form==='fox'?.9:.45,.25,c);draw('cone',at(h,i*.16,-.34,.82,Math.PI),.09,.24,.09,WHITE,.5)}
if(form==='tiger'){for(let k=0;k<6;k++)p('ball',0,2.05,-1+k*.4,1.6,1.1,.13,DARK);for(let k=0;k<5;k++)p('ball',Math.sin(T*4-k*.5)*.3,2+k*.22,-1.45-k*.32,.35,.35,.55,k%2?DARK:c)}
else for(let t=0;t<9;t++){const a0=(t-4)*.3;for(let k=1;k<7;k++)p('ball',Math.sin(a0)*k*.38+Math.sin(T*3+t+k*.4)*.1,1.9+Math.cos(a0)*k*.3,-1.3-k*.27,.55-Math.abs(k-4)*.07,.55-Math.abs(k-4)*.07,.6,k>4?WHITE:c,k>4?.8:.35)}}}
/* pose for the player by state */
function pose(){const a={},t=P.actT,swim=groundAt(P.x,P.z)<0&&P.y<=-.5,air=P.y>groundAt(P.x,P.z)+.15,m=P.sp||0;a.bob=Math.sin(T*2)*.02;
if(m>.5&&!air){const run=m>11,s=Math.sin(P.walk),amp=run?1.15:.65;a.ll=s*amp;a.lr=-s*amp;a.kl=Math.max(0,-Math.cos(P.walk))*amp;a.kr=Math.max(0,Math.cos(P.walk))*amp;a.al=-s*amp;a.ar=s*amp;a.el=a.er=run?-1.4:-.4;a.lean=run?.3:.08;a.bob=Math.abs(Math.cos(P.walk))*.08;a.cape=run?1:.4}
if(air){const up=P.vy>0;a.ll=up?-.9:-.3;a.kl=up?1.3:.4;a.lr=up?.2:.3;a.kr=.6;a.al=a.ar=up?-2.2:-.6;a.spread=up?.2:1.2;a.cape=.9}
if(swim){const s=Math.sin(T*6);a.lean=1.25;a.al=-2.6+s*1.3;a.ar=-2.6-s*1.3;a.ll=s*.4;a.lr=-s*.4;a.nod=-1;a.bob=-.2}
if(P.fly){a.lean=m>2?1.2:.15;a.al=a.ar=m>2?.5:-.4;a.spread=.5;a.ll=a.lr=.15;a.kl=.5;a.nod=m>2?-.9:0;a.cape=1.2}
const k=Math.min(1,t*5),swing=Math.sin(k*Math.PI);
if(P.act==='punch'&&t<.27){if(P.combo%2){a.ar=-1.6*swing;a.er=-.05}else{a.al=-1.6*swing;a.el=-.05}a.lean=.15}
else if(P.act==='kick'&&t<.45){a.lr=-1.9*Math.sin(Math.min(1,t*3)*3.14);a.kr=0;a.lean=-.35}
else if(P.act==='slash'&&t<.3){a.ar=-2.8+t*9;a.er=-.2;a.roll=(P.combo%2?-.2:.2)*swing;a.lean=.2}
else if(P.act==='shoot'&&t<.25){a.ar=-1.55+swing*.2;a.er=0}
else if(P.act==='reload'&&P.reload>0){a.ar=a.al=-.9;a.er=-1.4+Math.sin(t*14)*.3;a.el=-1.2;a.nod=.3}
else if(P.act==='cast'&&t<.5){a.ar=a.al=-1.55;a.er=a.el=0;a.spread=.3;a.lean=.15;a.ll=-.4;a.kl=.5;a.lr=.35}
else if((P.act==='ult'||P.act==='transform'||P.act==='power')&&t<1){a.spread=1.1;a.al=a.ar=-.5-Math.min(1,t*2)*.6;a.el=a.er=-1.3;a.nod=-.45;a.kl=a.kr=.5;a.ll=a.lr=-.25;a.bob=Math.sin(T*50)*.03}
else if(P.act==='dash'&&t<.3){a.lean=.9;a.al=a.ar=1.2;a.ll=-.8;a.lr=.9;a.cape=1.4}
else if(P.act==='flip'&&t<.45)a.lean=t/.45*6.283;
else if(P.act==='land'&&t<.25){a.bob=-.3;a.ll=a.lr=-.8;a.kl=a.kr=1.4}
else if(P.act==='blink'&&t<.2)a.lean=.4;
else if(P.act==='die'){const d=Math.min(1,t*1.5);a.lean=-1.55*d;a.bob=-.75*d;a.spread=1*d}
else if(P.act==='spawn'&&t<1){a.bob=(1-t)*3;a.spread=1.4*(1-t)+.1}
else if(P.act==='victory'&&t<2.2){a.ar=-3;a.er=0;a.al=-.5;a.el=-1.8;a.bob=Math.abs(Math.sin(t*7))*.25}
else if(P.act==='e_wave'&&t<3){a.ar=-2.6;a.er=Math.sin(t*10)*.7-.5;a.spread=.5}
else if(P.act==='e_dance'&&t<5){const s=Math.sin(t*8);a.al=-1.5+s;a.ar=-1.5-s;a.roll=s*.2;a.ll=Math.max(0,s)*-.6;a.lr=Math.max(0,-s)*-.6;a.bob=Math.abs(s)*.15}
else if(P.act==='e_sit'&&m<.5){a.bob=-.65;a.ll=a.lr=-1.5;a.kl=a.kr=1.3;a.al=a.ar=-.6}
else if(P.act==='e_bow'&&t<2){a.lean=Math.sin(Math.min(1,t)*3.14)*1}
else if(P.act==='e_flex'&&t<3){a.al=a.ar=-.1;a.spread=1.5;a.el=a.er=-2.2;a.nod=-.2}
return a}
/* ---------- render ---------- */
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
function env(){const day=clamp(Math.sin(time*6.283)*1.6+.5,0,1),dusk=clamp(1-Math.abs(day-.5)*2.4,0,1);let sky=mix([.05,.07,.18],[.55,.8,.98],day);sky=mix(sky,[.98,.55,.35],dusk*.7);
if(weather==='rain'||weather==='storm')sky=mix(sky,[.3,.34,.4],.7);if(weather==='fog')sky=mix(sky,[.75,.78,.82],.65);
const a=time*6.283,l=Math.hypot(Math.cos(a),.9,.45);return{sky,amb:mix([.35,.4,.6],[.62,.63,.68],day),sun:[Math.cos(a)/l,.9/l,.45/l],far:weather==='fog'?110:S.set.quality?330:200,day}}
function scene(i,list){const Tm=(x,y,z,ry,rx,rz)=>trs(x,y,z,ry,rx,rz),g=i.c,sand=[.93,.84,.6];
draw('cyl',Tm(i.x,.3,i.z),i.r*2+3,2.2,i.r*2+3,i.th==='volcano'?[.25,.18,.18]:sand);draw('cyl',Tm(i.x,1.3,i.z),i.r*2,1.4,i.r*2,g);draw('cyl',Tm(i.x,-3,i.z),i.r*1.7,5,i.r*1.7,[.35,.3,.28]);
for(const o of list){if(Math.hypot(o.x-P.x,o.z-P.z)>(S.set.quality?110:60))continue;const s=o.s;
switch(i.th){
case'jungle':case'float':{const h=4*s;draw('cyl',Tm(o.x,2+h/2,o.z),.5*s,h,.5*s,[.45,.3,.18]);for(let k=0;k<4;k++)draw('ball',Tm(o.x+Math.sin(k*1.7+o.a)*s,2+h+(k%2)*.7,o.z+Math.cos(k*1.7+o.a)*s),2.8*s,2*s,2.8*s,i.th==='float'?[.95,.65,.8]:[.14+k*.03,.5+k*.05,.2]);break}
case'desert':if(o.v<.5){const G=[.25,.55,.25];draw('limb',Tm(o.x,2+1.5*s,o.z),.7*s,3*s,.7*s,G);for(const k of [-1,1]){draw('limb',Tm(o.x+k*.55*s,2+1.6*s,o.z,0,0,1.57),.35*s,.9*s,.35*s,G);draw('limb',Tm(o.x+k*.9*s,2+2.1*s,o.z),.38*s,1.2*s,.38*s,G)}}else draw('cone',Tm(o.x,2+1.6*s,o.z,o.a),4*s,3.2*s,4*s,[.86,.7,.4]);break;
case'snow':{draw('cyl',Tm(o.x,2.6,o.z),.4,1.2,.4,[.4,.28,.2]);for(let k=0;k<3;k++){draw('cone',Tm(o.x,3.6+k*.9*s,o.z),(2.8-k*.7)*s,1.7*s,(2.8-k*.7)*s,[.2,.42,.36]);draw('cone',Tm(o.x,4.1+k*.9*s,o.z),(1.5-k*.4)*s,.8*s,(1.5-k*.4)*s,[.97,.98,1])}break}
case'village':if(o.v<.3){const c=[[.93,.86,.72],[.8,.55,.45],[.6,.72,.85]][(o.a|0)%3];draw('box',Tm(o.x,3.5,o.z,o.a),3.4*s,3,3*s,c);draw('cone',Tm(o.x,6,o.z,o.a),5.4*s,2,5*s,[.7,.22,.2]);const d=Tm(o.x,2,o.z,o.a);draw('box',mul(d,Tm(0,.8,1.5*s+.03)),.8,1.6,.08,[.35,.2,.1]);for(const k of [-1,1])draw('box',mul(d,Tm(k*1.1*s,2,1.5*s+.03)),.6,.6,.08,[1,.9,.5],.7)}else{draw('cyl',Tm(o.x,3.8,o.z,0,0,Math.sin(o.a)*.15),.4,3.8,.4,[.55,.38,.2]);for(let k=0;k<5;k++)draw('ball',mul(Tm(o.x,5.8,o.z,k*1.26+o.a,.4),Tm(0,0,1.1)),.6,.14,2.3,[.2,.65,.3])}break;
case'fort':case'castle':if(o.v<.5){const c=i.th==='fort'?[.82,.84,.88]:[.5,.5,.56],h=(4+o.v*8)*s;draw('cyl',Tm(o.x,2+h/2,o.z),2.6*s,h,2.6*s,c);draw('cone',Tm(o.x,2+h+1.2,o.z),3.3*s,2.4,3.3*s,i.th==='fort'?[.15,.3,.6]:[.35,.15,.2]);draw('box',Tm(o.x,2+h*.6,o.z+1.3*s),.5,.9,.15,[1,.85,.4],.8)}else draw('box',Tm(o.x,3,o.z,o.a),3*s,2,1,[.55,.55,.6]);break;
case'volcano':case'raid':if(o.v<.35)draw('cone',Tm(o.x,2+2.5*s,o.z,o.a),3*s,5*s,3*s,i.th==='raid'?[.45,.2,.7]:[.22,.16,.16]);else draw('ball',Tm(o.x,2.05,o.z),2.4*s,.3,2*s,i.th==='raid'?[.6,.4,1]:[1,.38,.05],.95);break;
case'sakura':{draw('cyl',Tm(o.x,3.2,o.z,0,0,.1),.5,2.6,.5,[.35,.2,.18]);for(let k=0;k<5;k++)draw('ball',Tm(o.x+Math.sin(k*1.4)*1.3*s,5+(k%3)*.6,o.z+Math.cos(k*1.4)*1.3*s),2.4*s,1.6*s,2.4*s,k%2?[1,.7,.82]:[.98,.55,.72]);draw('box',Tm(o.x+Math.sin(T+o.a*3)*2,2+((o.a-T*.7)%4+4)%4,o.z+1,T*3,T*2),.18,.04,.14,[1,.75,.85],.5);if(o.v<.12){for(const k of[-2,2])draw('cyl',Tm(o.x+k,4,o.z),.5,4,.5,[.8,.15,.1]);draw('box',Tm(o.x,6,o.z),6.5,.5,.8,[.8,.15,.1]);draw('box',Tm(o.x,5.2,o.z),5,.3,.4,[.15,.1,.1])}break}
case'swamp':{if(o.v<.5){draw('cyl',Tm(o.x,4,o.z,0,0,Math.sin(o.a)*.3),.6,4,.6,[.25,.2,.12]);for(let k=0;k<4;k++)draw('limb',Tm(o.x+Math.sin(k*1.6)*1.2,6,o.z+Math.cos(k*1.6)*1.2),.25,2.4,.25,[.3,.45,.18])}else if(o.v<.75)draw('cyl',Tm(o.x,2.06,o.z),3.5*s,.1,2.6*s,[.25,.4,.15],.3);else{draw('ball',Tm(o.x,2.5+Math.sin(T*2+o.a)*.2,o.z),.5,.5,.5,[.7,1,.3],1);draw('cyl',Tm(o.x+1,2.6,o.z),.12,1.2,.12,[.35,.55,.2])}break}
case'crystal':{for(let k=0;k<3;k++)draw('cone',Tm(o.x+(k-1)*.9*s,2+(1.6+k*.7)*s,o.z,0,0,(k-1)*.3),1.1*s,(3+k*1.3)*s,1.1*s,[[.5,.85,1],[.75,.5,1],[1,.6,.9]][(k+(o.a|0))%3],.55);break}
case'candy':{if(o.v<.5){draw('cyl',Tm(o.x,3.4,o.z),.25,3,.25,[1,1,1]);draw('ball',Tm(o.x,5.4,o.z,o.a),2.6*s,2.6*s,.7,[1,.35,.5],.25);draw('ring',Tm(o.x,5.4,o.z,o.a,1.57),2*s,3,2*s,[1,1,1],.4)}else if(o.v<.75){for(let k=0;k<5;k++)draw('cyl',Tm(o.x,2.4+k*.8,o.z),.8,.8,.8,k%2?[1,1,1]:[.9,.1,.2])}else draw('ball',Tm(o.x,2.3,o.z),2.2*s,1.8*s,2.2*s,[[.5,.9,.6],[1,.8,.3],[.6,.6,1]][(o.a|0)%3],.3);break}
case'grave':{if(o.v<.6){draw('box',Tm(o.x,2.8,o.z,o.a*.2,0,Math.sin(o.a)*.15),1.1,1.6,.35,[.55,.56,.6]);draw('cyl',Tm(o.x,3.6,o.z,o.a*.2,1.57,0),1.1,.35,1.1,[.55,.56,.6])}else if(o.v<.8){draw('cyl',Tm(o.x,4,o.z),.4,4,.4,[.18,.14,.14]);for(const k of[-1,1])draw('limb',Tm(o.x+k*.8,5.4,o.z,0,0,-k*.9),.2,2,.2,[.18,.14,.14])}else draw('ball',Tm(o.x,3+Math.sin(T+o.a)*.6,o.z),.5,.7,.5,[.5,1,.8],1,.9);break}
case'mushroom':{const h=(2+o.v*4)*s;draw('limb',Tm(o.x,2+h/2,o.z),.9*s,h,.9*s,[.95,.92,.82]);draw('ball',Tm(o.x,2+h,o.z),3.6*s,1.8*s,3.6*s,[[.9,.2,.25],[.6,.35,.9],[1,.6,.15]][(o.a|0)%3]);for(let k=0;k<4;k++)draw('ball',Tm(o.x+Math.sin(k*1.57+o.a)*1.1*s,2+h+.65*s,o.z+Math.cos(k*1.57+o.a)*1.1*s),.55*s,.25*s,.55*s,[1,1,.95],.3);break}
case'tech':{const h=(3+o.v*7)*s;draw('box',Tm(o.x,2+h/2,o.z,o.a),2*s,h,2*s,[.25,.3,.4]);for(let k=1;k<h/1.4;k++)draw('box',Tm(o.x,2+k*1.4,o.z,o.a),2.06*s,.2,2.06*s,[.2,.9,1],.9);if(o.v<.25)draw('ring',Tm(o.x,3+h+Math.sin(T*2+o.a),o.z,T),3,4,3,[1,.3,.8],1);break}
case'coral':for(let k=0;k<3;k++)draw('limb',Tm(o.x+(k-1)*.5*s,2+(1+k*.4)*s,o.z,o.a,0,(k-1)*.4+Math.sin(T+o.a)*.08),.5*s,(2+k*.8)*s,.5*s,[[1,.4,.5],[1,.65,.2],[.7,.4,.9]][(o.a|0)%3],.25);if(o.v<.2)draw('ball',Tm(o.x,6+Math.sin(T+o.a)*2,o.z),.8,.8,.8,[.7,.95,1],.8);break}}
for(const o of list){if(Math.hypot(o.x-P.x,o.z-P.z)>45||!S.set.quality)continue;for(let k=0;k<6;k++){const x=o.x+Math.sin(k*2.3+o.a)*(2+k*.6),z=o.z+Math.cos(k*3.1+o.a)*(2+k*.6);if(Math.hypot(x-i.x,z-i.z)>i.r-1)continue;if(k<3)for(let j=-1;j<=1;j++)draw('cone',Tm(x+j*.15,2.25,z,0,0,j*.45),.14,.55+k*.08,.14,g.map(v=>v*.72));else if(k<5){draw('cyl',Tm(x,2.2,z),.06,.45,.06,[.2,.5,.2]);draw('ball',Tm(x,2.45,z),.26,.18,.26,[[1,.9,.3],[1,.45,.6],[.7,.6,1]][(o.a+k|0)%3],.35)}else draw('ball',Tm(x,2.1,z,o.a),.9*o.s,.55*o.s,.7*o.s,[.55,.54,.52])}}
for(let k=0;k<22;k++){const q=k/22*6.283,w=Math.sin(T*1.6+k)*.35;draw('ball',Tm(i.x+Math.sin(q)*(i.r+1.9+w),.12,i.z+Math.cos(q)*(i.r+1.9+w),q),i.r*.17,.12,.8,[.97,.99,1],.5)}
if(i.th==='volcano'){draw('cone',Tm(i.x,11,i.z-i.r*.35),22,20,22,[.28,.18,.17]);draw('ball',Tm(i.x,20,i.z-i.r*.35),4,2+Math.sin(T*3)*.4,4,[1,.4,.05],1)}
if(i.th==='float')for(let k=0;k<5;k++){const a=k*1.26,y=10+Math.sin(T+k)*1.5,x=i.x+Math.cos(a)*i.r,z=i.z+Math.sin(a)*i.r;draw('cyl',Tm(x,y,z),7,1.2,7,i.c);draw('cone',Tm(x,y-3,z,0,Math.PI),6,5,6,[.45,.38,.3])}
if(i.th==='castle'){draw('box',Tm(i.x,9,i.z-i.r*.6),12,14,8,[.45,.45,.52]);for(const k of [-7,7]){draw('cyl',Tm(i.x+k,11,i.z-i.r*.6),5,18,5,[.52,.52,.6]);draw('cone',Tm(i.x+k,23,i.z-i.r*.6),6.4,6,6.4,[.4,.12,.2])}}}
function render(){const E=env(),night=1-E.day;let sx=0,sy=0;if(cam.shake>.01){sx=rnd(-1,1)*cam.shake;sy=rnd(-1,1)*cam.shake;cam.shake*=.88}else cam.shake=0;
const tall=P.form>0?2:0,dist=cam.dist+(P.form>0?7:0),at=[P.x,P.y+1.6+tall,P.z],eye=[P.x+Math.sin(cam.yaw)*Math.cos(cam.pitch)*dist+sx,at[1]+Math.sin(cam.pitch)*dist+sy,P.z+Math.cos(cam.yaw)*Math.cos(cam.pitch)*dist];eye[1]=Math.max(eye[1],groundAt(eye[0],eye[2])+.6);
GFX.begin(eye,[at[0]+sx,at[1]+sy,at[2]],E,T,S.set.quality?Math.min(devicePixelRatio,1.5):.85);
draw('grid',trs(Math.round(P.x/8)*8,-.05,Math.round(P.z/8)*8),500,1,500,mix([.04,.16,.3],[.1,.55,.72],E.day));
draw('ball',trs(eye[0]+E.sun[0]*300,E.sun[1]*200,eye[2]-260),18,18,18,night>.5?[.85,.9,1]:[1,.93,.6],1);
for(let k=0;k<9;k++){const cx=((k*97+T*1.5)%440)-220;for(let j=0;j<3;j++)draw('ball',trs(cx+j*7,48+(k%3)*6+(j===1?2:0),((k*173)%400)-200),13,5,8,mix(E.sky,WHITE,.75),.6)}
isl().forEach((i,k)=>{if(Math.hypot(i.x-P.x,i.z-P.z)<E.far+i.r)scene(i,scenery[k])});
for(const n of NPCS()){if(Math.hypot(n.x-P.x,n.z-P.z)>60)continue;figure(n.x,2,n.z,Math.atan2(P.x-n.x,P.z-n.z),1,{skin:'#e8b48c',hair:'#eee',hairStyle:3,shirt:{quest:'#e0a020',shop:'#2e8b57',gacha:'#8a3fd1',trade:'#c8553d',gate:'#19d3ff',ferry:'#1d4e89'}[n.role],pants:'#333',eyes:'#111'},{bob:Math.sin(T*2+n.x)*.03,ar:-.3,al:0});if(n.role==='gate'){for(let k=0;k<3;k++)draw('ring',trs(n.x,4,n.z-2,T*(k+1)*.6,1.57),5-k,3,5-k,[[.1,.8,1],[.6,.4,1],[1,1,1]][k],1);draw('cyl',trs(n.x,16,n.z-2),1.2,30,1.2,[.2,.9,1],1,.55)}
draw('cone',trs(n.x,5+Math.sin(T*3)*.2,n.z,T,Math.PI),.7,.9,.7,[1,.85,.2],1)}
for(const c of chests)if(Date.now()>(S.chests[c.id]||0)){draw('box',trs(c.x,2.5,c.z),1.4,.9,1,[.55,.32,.12]);draw('cyl',trs(c.x,2.95,c.z,0,0,1.5708),.8,1.4,1,[.65,.4,.15]);draw('box',trs(c.x,2.75,c.z),.22,1.15,1.06,[1,.8,.2],.6)}
for(const d of drops){const f=FRUITS[d.id],y=Math.max(groundAt(d.x,d.z),0)+1+Math.sin(T*3)*.3;draw('ball',trs(d.x,y,d.z,T),1.1,1,1.1,f.c,.3);for(let k=0;k<6;k++)draw('ball',trs(d.x+Math.sin(k+T)*.42,y+Math.cos(k*2)*.3,d.z+Math.cos(k+T)*.42),.25,.25,.25,f.c.map(v=>v*.5+.5));draw('limb',trs(d.x,y+.7,d.z,T,0,.4),.14,.5,.14,[.25,.6,.2])}
for(const e of ents){if(Math.hypot(e.x-P.x,e.z-P.z)>(S.set.quality?75:45)||e.dead>1.2)continue;const s=Math.sin(e.walk),a=e.moving?{ll:s*.8,lr:-s*.8,al:-s*.8,ar:s*.8,kl:.4,kr:.4}:{bob:Math.sin(T*2+e.hx)*.03};if(e.atk>0){a.ar=-1.7;a.er=0;a.lean=.3}if(e.dead){a.lean=-1.5*Math.min(1,(e.dead-1)*3+1);a.bob=-.7}else if(e.stun>0)a.lean=-.25;
const f=figure(e.x,e.y,e.z,e.ry,e.scale,e.look,a,{flash:e.hurt>0,weapon:e.boss?'sword':'',acc:e.boss?'Captain Coat':'',blade:[1,.35,.35]});if(e.boss&&!e.dead)for(const k of [-1,1])draw('cone',f.at(f.head,k*.25,.55,0,0,-k*.4),.16,.6,.16,[.9,.2,.2],.3)}
for(const m of S.crew.mates){const k=S.crew.mates.indexOf(m),x=P.x-Math.sin(P.ry+(k-1)*.7)*3.2,z=P.z-Math.cos(P.ry+(k-1)*.7)*3.2;figure(x,Math.max(groundAt(x,z),-.8),z,P.ry,.95,{...S.look,shirt:['#2a9d8f','#e9c46a','#9b5de5'][k%3],hairStyle:(k+2)%4},P.sp>1?{ll:Math.sin(P.walk+k)*.8,lr:-Math.sin(P.walk+k)*.8}:{})}
const f=FRUITS[S.fruit],blink=P.act==='blink'&&P.actT<.08;
if(!blink){if(P.form>0&&f&&f.form)creature(f.form,f);else figure(P.x,P.y,P.z,P.ry,1,S.look,pose(),{weapon:P.weapon==='melee'?'':P.weapon,acc:S.acc,will:P.will?hex(S.will):null})}
if(P.y<=groundAt(P.x,P.z)+.2&&groundAt(P.x,P.z)<0)draw('ring',trs(P.x,.3,P.z),2+Math.sin(T*5)*.2,1,2+Math.sin(T*5)*.2,WHITE,1);
for(const w of walls){const h=w.h*Math.min(1,(4-w.t)*6,w.t*2);draw('cone',trs(w.x,w.y+h/2,w.z,w.x),2,h,2,w.c,.35)}
GFX.glow();
for(const p of proj){draw('ball',trs(p.x,p.y,p.z),p.s,p.s,p.s,WHITE,1,.9);draw('ball',trs(p.x,p.y,p.z),p.s*1.9,p.s*1.9,p.s*1.9,p.c,1,.5)}
for(const q of parts)draw('ball',trs(q.x,q.y,q.z),q.s,q.s,q.s,q.c,1,q.t/q.l);
for(const e of fx){const k=1-e.t/e.l,al=e.t/e.l;
if(e.k==='ring'){const r=.5+e.r*2*Math.sqrt(k);draw('ring',trs(e.x,e.y,e.z),r,2,r,e.c,1,al);draw('ring',trs(e.x,e.y+.3,e.z),r*.7,3,r*.7,WHITE,1,al*.6)}
if(e.k==='dome'){const r=e.r*2*Math.sqrt(k);draw('ball',trs(e.x,e.y,e.z),r,r,r,e.c,1,al*.45)}
if(e.k==='crack')for(let j=0;j<9;j++){const a=e.a+j*.7,m=trs(e.x,e.y,e.z,a);const L=e.r*(.6+(j%3)*.2);draw('box',mul(m,trs(0,0,L*.3)),.18,.03,L*.6,DARK,1,al);draw('box',mul(m,trs(L*.08,0,L*.75,.45)),.1,.03,L*.45,DARK,1,al)}
if(e.k==='beam'){const m=trs(e.x,e.y,e.z,e.a,1.5708),w=e.w*(.4+Math.sin(k*3.14));draw('cyl',mul(m,trs(0,e.len/2,0)),w*.5,e.len,w*.5,WHITE,1,al);draw('cyl',mul(m,trs(0,e.len/2,0)),w*1.3,e.len,w*1.3,e.c,1,al*.55);for(let j=1;j<5;j++)draw('ring',mul(m,trs(0,j*e.len/5*((k+.3)),0)),w*3,3,w*3,e.c,1,al)}
if(e.k==='slash'){const m=trs(P.x,P.y+1.3,P.z,P.ry,0,e.side*.45);for(let j=0;j<11;j++){const a=(j/10-.5)*2.6*e.side*(.4+k);draw('box',mul(m,trs(Math.sin(a)*2.6*e.big,0,Math.cos(a)*2.6*e.big,a)),.8*e.big,.08,.5*(1-Math.abs(j-5)/7)*e.big,e.c,1,al)}}}
for(const [on,c] of [[P.aura,S.aura],[P.buff>0||P.form>0,f?f.col:'#fff'],[P.will,S.will]])if(on){const col=hex(c);for(let j=0;j<10;j++){const a=j*.63+T*2,h=(T*2+j*.37)%1;draw('cone',trs(P.x+Math.cos(a)*.9,P.y+.3+h*2.4,P.z+Math.sin(a)*.9),.3*(1-h),1.3,.3*(1-h),col,1,.65*(1-h))}draw('ring',trs(P.x,P.y+.08,P.z,T*3),2.8,1,2.8,col,1,.8)}
if((P.act==='power'||P.act==='transform'||P.act==='ult')&&P.actT<1){const r=6*(1-P.actT);draw('ring',trs(P.x,P.y+.2,P.z,T*4),r,2,r,WHITE,1,.8);draw('ring',trs(P.x,P.y+1.2,P.z,-T*3,.5),r*.7,2,r*.7,f?f.c:WHITE,1,.7)}
if(weather==='rain'||weather==='storm')for(let j=0;j<90;j++){const x=P.x+((j*37)%40)-20,z=P.z+((j*53)%40)-20,y=P.y+14-((T*28+j*3.7)%16);draw('box',trs(x,y,z),.03,.7,.03,[.7,.8,1],1,.55)}
for(const k of tasks)k.show&&k.show(k.t);
for(const e of ents){if(e.dead||Math.hypot(e.x-P.x,e.z-P.z)>50)continue;if(e.frz>0)draw('box',trs(e.x,e.y+1.2*e.scale,e.z),1.6*e.scale,2.6*e.scale,1.2*e.scale,[.6,.9,1],.8,.4);if(e.mark>0)draw('ring',trs(e.x,e.y+3.2*e.scale,e.z,T*4,1.57),1,1,1,[1,.2,.3],1);if(e.weak>0)draw('cone',trs(e.x,e.y+3*e.scale,e.z,T,3.14),.5,.7,.5,[.6,.4,.9],1,.8);if(e.slow>0)draw('ring',trs(e.x,e.y+.3,e.z,T),2,3,2,[.6,.6,.3],1,.8)}
if(A.rainbow){S.aura='#'+[0,2,4].map(k=>(Math.sin(T*3+k)*127+128|0).toString(16).padStart(2,'0')).join('');P.aura=true}
if(A.esp)for(const e of live())draw('cyl',trs(e.x,14,e.z),.25,22,.25,e.boss?[1,.2,.2]:[1,1,.3],1,.5);
/* floating text */
for(const t of texts){t.t-=.016;t.y+=.03;const p=GFX.project(t.x,t.y,t.z);if(p){t.d.style.transform=`translate(${p[0]}px,${p[1]}px)`;t.d.style.opacity=t.t*2}if(t.t<=0)t.d.remove()}texts=texts.filter(t=>t.t>0)}
let last=0,hud=0;function loop(ms){requestAnimationFrame(loop);const dt=Math.min(.05,(ms-last)/1000||.016);last=ms;if(!running)return;if(!paused)update(dt);else T+=dt*.3;render();if((hud+=dt)>.1){hud=0;UI.hud()}}

/* ================= v2 SKILL SYSTEM: pattern x model x effect ================= */
let tasks=[];
/* shape,model,effect for skill 1,2,3,ultimate of every fruit */
const KIT={
Rocket:'shot,rocket,burn leap,rocket,push fan,rocket,stun meteor,rocket,burn',
Spin:'boomerang,disc,bleed rush,disc,push tornado,cloud,launch vortex,disc,slow',
Blade:'fan,sword,bleed zigzag,sword,bleed orbit,sword,bleed flurry,sword,bleed',
Spring:'beam,spring,push bounce,spring,stun stomp,spring,launch leap,spring,launch',
Bomb:'lob,bomb,burn mines,bomb,push wave,bomb,launch rain,bomb,burn',
Smoke:'cone,cloud,slow flurry,cloud,weaken field,cloud,weaken cage,cloud,slow',
Spike:'fan,spike,bleed rush,spike,bleed erupt,spike,bleed rain,spike,poison',
Flame:'homing,flame,burn rush,flame,burn pillar,flame,burn meteor,sun,burn',
Ice:'fan,gem,freeze wallline,gem,freeze wave,gem,freeze stop,snow,freeze',
Sand:'boomerang,blade,bleed grab,hand,slow tornado,rock,weaken field,spike,slow',
Dark:'vortex,orb,weaken wave,skull,drain shot,hole,drain stop,hole,weaken',
Eagle:'fan,feather,bleed leap,bird,launch cone,feather,push form',
Diamond:'spiral,gem,bleed rush,gem,stun wallline,cube,push shield,gem,none',
Light:'beam,star,mark flurry,star,stun wave,sun,mark rain,star,mark',
Rubber:'beam,fist,push leap,fist,stun cone,fist,stun orbit,fist,push',
Ghost:'homing,skull,drain swap,skull,weaken minions,ghost,drain levitate,hand,weaken',
Magma:'lob,rock,burn wallline,rock,burn erupt,flame,burn meteor,rock,burn',
Quake:'cross,ring,stun erupt,rock,launch stomp,ring,stun levitate,rock,launch',
Buddha:'beam,hand,push leap,lotus,launch wave,bell,stun form',
Love:'snipe,heart,weaken cage,heart,slow spiral,heart,drain healzone,heart,none',
Creation:'fan,hammer,push wallline,gear,stun meteor,hammer,stun turret,gear,mark',
Spider:'shot,web,slow swap,web,slow cage,web,freeze minions,spider,poison',
Sound:'cone,note,stun zigzag,note,stun stomp,note,push turret,note,weaken',
Phoenix:'fan,bird,burn healzone,flame,none pillar,bird,burn form',
Portal:'sweep,door,bleed swap,door,stun grab,door,launch rain,door,push',
Lightning:'beam,bolt,shock flurry,bolt,shock chain,bolt,shock pillar,bolt,shock',
Pain:'bounce,orb,mark wave,orb,push vortex,eye,mark sweep,eye,drain',
Blizzard:'spiral,snow,freeze rush,snow,freeze field,snow,freeze rain,gem,freeze',
Gravity:'snipe,hole,stun vortex,rock,launch levitate,orb,stun meteor,hole,launch',
Mammoth:'rush,fang,launch sweep,limb,push minions,mammoth,push form',
'T-Rex':'leap,fang,bleed orbit,limb,push cone,skull,stun form',
Dough:'beam,donut,stun cage,donut,slow rush,roller,push orbit,donut,slow',
Shadow:'minions,bat,drain swap,bat,weaken wave,eye,weaken stop,bat,drain',
Venom:'lob,drop,poison chain,snake,poison field,drop,poison form',
Gas:'bounce,drop,poison rush,cloud,poison mines,drop,poison tornado,skull,poison',
Spirit:'homing,ghost,freeze healzone,lotus,none chain,ghost,drain turret,ghost,burn',
Tiger:'cross,fang,bleed flurry,limb,bleed cone,fang,weaken form',
Yeti:'lob,snow,freeze rush,rock,freeze stomp,snow,freeze form',
Magnet:'sweep,cube,shock grab,gear,stun orbit,cube,bleed meteor,gear,shock',
Kitsune:'homing,star,drain flurry,flame,burn spiral,flame,burn form',
Control:'sweep,sword,bleed swap,cube,stun levitate,cube,weaken stop,cross,mark',
Dragon:'sweep,flame,burn leap,limb,launch stomp,rock,launch form'};
/* models: every one is drawn differently */
function piece(m,x,y,z,a,s,c,al=1){const M=trs(x,y,z,a),L=c.map(v=>v*.45+.55),D=c.map(v=>v*.45),d=(k,px,py,pz,w,h,l,col,rx=0,rz=0,ry=0,e=.7)=>draw(k,mul(M,trs(px*s,py*s,pz*s,ry,rx,rz)),w*s,h*s,l*s,col,e,al),t=T*9;
switch(m){
case'rocket':d('cyl',0,0,0,.45,1.3,.45,L,1.57);d('cone',0,0,.95,.45,.6,.45,c,1.57);for(const i of [-1,1])d('box',i*.3,0,-.5,.3,.06,.4,D);d('cone',0,0,-1,.4,.7+Math.sin(t*3)*.2,.4,[1,.7,.1],-1.57);break;
case'disc':d('cyl',0,0,0,1.5,.1,1.5,c,0,0,t);for(let k=0;k<6;k++)d('cone',Math.sin(k+t)*.85,0,Math.cos(k+t)*.85,.25,.5,.1,L,1.57,0,k+t);break;
case'sword':d('box',0,0,.4,.14,.06,1.6,L);d('cone',0,0,1.4,.16,.45,.07,L,1.57);d('box',0,0,-.45,.55,.1,.12,[1,.8,.2]);d('cyl',0,0,-.75,.14,.5,.14,D,1.57);break;
case'spring':for(let k=0;k<6;k++)d('ring',0,0,k*.28-.7,.8,1,.8,k%2?c:L,1.57);d('ball',0,0,1,.7,.7,.7,c);break;
case'bomb':d('ball',0,0,0,1.1,1.1,1.1,[.1,.1,.13],0,0,0,0);d('cyl',0,.62,0,.3,.2,.3,D);d('ball',0,.85,0,.22+Math.sin(t*4)*.08,.25,.22,[1,.8,.2]);break;
case'cloud':for(let k=0;k<6;k++)d('ball',Math.sin(k*2+T*2)*.6,Math.cos(k*3+T)*.35,Math.cos(k*2+T*2)*.6,.9,.75,.9,k%2?c:L,0,0,0,.4);break;
case'spike':for(let k=0;k<5;k++)d('cone',(k-2)*.22,(k%2)*.2,-Math.abs(k-2)*.22,.2,1.2,.2,k%2?c:L,1.57);break;
case'flame':for(let k=0;k<4;k++)d('cone',Math.sin(t+k*2)*.2,.15+Math.sin(t*1.3+k)*.1,-k*.3,.75-k*.13,1.2-k*.18,.75-k*.13,k?c:[1,.9,.3],-.5);d('ball',0,-.2,0,.7,.7,.7,c);break;
case'sun':d('ball',0,0,0,1.5,1.5,1.5,[1,.93,.5]);for(let k=0;k<10;k++)d('cone',Math.sin(k*.63+T*2)*1.05,Math.cos(k*.63+T*2)*1.05,0,.25,.8,.25,c,0,-k*.63-T*2);break;
case'gem':d('cone',0,0,.5,.6,1,.6,L,1.57);d('cone',0,0,-.3,.6,.6,.6,c,-1.57);break;
case'snow':for(let k=0;k<3;k++){d('box',0,0,0,1.6,.12,.12,L,0,k*1.05+t*.3);}d('ball',0,0,0,.55,.55,.55,c);break;
case'blade':for(let k=0;k<7;k++){const q=(k-3)*.32;d('box',Math.sin(q)*1.1,0,Math.cos(q)*1.1-.8,.42,.07,.3-Math.abs(k-3)*.06,c,0,0,q)}break;
case'hand':d('ball',0,0,0,1,1,.45,c);for(let k=0;k<4;k++)d('limb',(k-1.5)*.25,.7,0,.24,.75,.24,L);d('limb',.65,.1,0,.26,.65,.26,L,0,-1);break;
case'orb':d('ball',0,0,0,1,1,1,c);d('ring',0,0,0,1.9,1,1.9,L,.6,0,t*.6);d('ring',0,0,0,1.6,1,1.6,c,-.8,.4,-t*.5);break;
case'skull':d('ball',0,.1,0,1.05,1,1,L,0,0,0,.35);d('box',0,-.45,.15,.6,.35,.6,L,0,0,0,.35);for(const i of [-1,1])d('ball',i*.24,.1,.45,.3,.34,.15,[.08,0,.12],0,0,0,0);d('ball',0,-.14,.5,.13,.18,.1,D);break;
case'hole':d('ball',0,0,0,1.2,1.2,1.2,[.02,0,.05],0,0,0,0);d('ring',0,0,0,2.4,2,2.4,c,.35,0,t*.4);d('ring',0,0,0,3,1,3,L,-.25,.2,-t*.3);break;
case'feather':d('limb',0,0,0,.45,1.6,.1,c,1.57);d('box',0,0,0,.05,.12,1.7,L);break;
case'bird':{const f=Math.sin(t)*.6;d('ball',0,0,0,.6,.5,1,c);d('ball',0,.25,.6,.4,.4,.4,L);d('cone',0,.22,.92,.16,.35,.16,[1,.7,.1],1.57);for(const i of [-1,1])d('box',i*.85,f*.5,0,1.3,.08,.55,c,0,i*f);d('box',0,0,-.75,.55,.06,.6,D);break}
case'cube':d('box',0,0,0,.9,.9,.9,c,t*.25,t*.2);d('box',0,0,0,1.05,.16,1.05,L,t*.25,t*.2);break;
case'star':for(let k=0;k<4;k++)d('cone',Math.sin(k*1.57)*.55,Math.cos(k*1.57)*.55,0,.35,1,.18,c,0,-k*1.57);d('ball',0,0,0,.55,.55,.3,L);break;
case'fist':d('ball',0,0,.2,1.1,1,1,c);for(let k=0;k<4;k++)d('ball',(k-1.5)*.26,.12,.7,.27,.36,.3,L);d('limb',0,0,-.9,.45,1.5,.45,c,1.57);break;
case'ghost':d('ball',0,.3,0,.95,.95,.95,L,0,0,0,.6);d('cone',0,-.4,0,.95,1.1,.95,c,3.14);for(const i of [-1,1])d('ball',i*.2,.38,.43,.17,.26,.1,[.05,.05,.15]);break;
case'rock':d('box',0,0,0,1,.8,.9,[.35,.27,.24],T*4,T*3,0,0);d('box',.2,.15,.1,.75,.8,.7,[.45,.35,.3],T*3,.6,.8,.1);d('ball',-.3,-.1,.2,.4,.4,.4,c);break;
case'ring':for(let k=0;k<3;k++)d('ring',0,0,k*.35,1.4+k*.7,1,1.4+k*.7,k%2?L:c,1.57);break;
case'lotus':for(let k=0;k<8;k++)d('limb',Math.sin(k*.785)*.55,.15,Math.cos(k*.785)*.55,.45,1,.16,k%2?c:L,.9,0,k*.785);d('ball',0,.1,0,.5,.35,.5,[1,.9,.3]);break;
case'bell':d('cyl',0,0,0,1.1,1,1.1,c);d('ball',0,.5,0,1.1,.7,1.1,c);d('ring',0,-.5,0,1.6,3,1.6,[1,.9,.4]);d('ball',0,-.65,0,.3,.3,.3,D);break;
case'heart':for(const i of [-1,1])d('ball',i*.3,.25,0,.72,.72,.5,c);d('cone',0,-.3,0,1.22,.85,.48,c,3.14);break;
case'hammer':d('box',0,.6,0,1.5,.8,.8,c,0,0,0,.35);d('cyl',0,-.4,0,.24,1.4,.24,[.45,.28,.15]);for(const i of [-1,1])d('box',i*.78,.6,0,.12,.95,.95,L);break;
case'gear':d('cyl',0,0,0,1.1,.3,1.1,c,1.57);for(let k=0;k<8;k++)d('box',Math.sin(k*.785+t*.3)*.68,Math.cos(k*.785+t*.3)*.68,0,.28,.28,.3,L,0,-k*.785-t*.3);d('cyl',0,0,0,.4,.34,.4,D,1.57);break;
case'web':for(let k=0;k<4;k++)d('box',0,0,0,2.2,.05,.05,L,0,k*.785);for(const q of [.8,1.5,2.1])d('ring',0,0,0,q,.5,q,c,1.57);break;
case'spider':d('ball',0,0,-.25,.8,.6,.9,D);d('ball',0,0,.35,.45,.4,.45,c);for(const i of [-1,1])for(let k=0;k<4;k++)d('box',i*.75,.05,(k-1.5)*.35,.9,.08,.08,c,0,i*(Math.sin(t+k)*.25-.4));break;
case'note':d('ball',-.25,-.45,0,.55,.42,.4,c);d('box',0,.15,0,.1,1.25,.1,c);d('box',.3,.65,0,.6,.22,.1,L,0,-.3);break;
case'door':d('ring',0,0,0,2,3,2.6,c,1.57);d('ball',0,0,0,1.3,1.8,.1,[.08,.03,.2]);for(let k=0;k<5;k++)d('ball',Math.sin(t*.5+k*1.26)*.5,Math.cos(t*.5+k*1.26)*.75,.1,.12,.12,.1,L);break;
case'bolt':for(let k=0;k<5;k++)d('box',(k%2?.25:-.25),0,k*.45-.9,.16,.16,.75,k%2?L:c,0,0,(k%2?-.6:.6));break;
case'eye':d('ball',0,0,0,1.4,.75,.5,L);d('ball',0,0,.25,.55,.55,.2,c);d('ball',0,0,.36,.18,.45,.1,[.03,0,.03]);for(let k=0;k<6;k++)d('cone',Math.sin(k*1.05)*.9,Math.cos(k*1.05)*.7,-.1,.14,.5,.14,D,0,-k*1.05);break;
case'donut':d('ring',0,0,0,1.6,5,1.6,L,1.57,0,0,.3);d('ring',0,0,.14,1.5,3,1.5,c,1.57);break;
case'roller':d('cyl',0,0,0,1.1,2.2,1.1,L,T*9,1.57,0,.25);for(const i of [-1,1])d('cyl',i*1.4,0,0,.3,.6,.3,[.55,.35,.18],0,1.57);break;
case'fang':for(const i of [-1,1]){d('cone',i*.4,.35,0,.36,1,.36,[1,.97,.9],3.14,i*.25);d('cone',i*.3,-.45,0,.28,.7,.28,[1,.97,.9],0,-i*.2)}d('ring',0,0,-.3,2,2,2,c,1.57);break;
case'limb':d('limb',0,0,0,.75,2.4,.75,c,1.3,0,0,.3);d('ball',0,.35,1.2,.95,.7,.95,c);for(let k=0;k<3;k++)d('cone',(k-1)*.28,.2,1.75,.16,.5,.16,[1,1,1],1.8);break;
case'drop':d('ball',0,-.15,0,.8,.8,.8,c);d('cone',0,.45,0,.65,.8,.65,c);d('ball',.18,.02,.3,.2,.2,.2,L);break;
case'snake':for(let k=0;k<6;k++)d('ball',Math.sin(t*.7+k)*.25,0,.7-k*.35,.6-k*.06,.55-k*.05,.55,k%2?c:D);for(const i of [-1,1]){d('ball',i*.17,.2,.9,.13,.13,.1,[1,.9,.2]);d('cone',i*.14,-.3,.95,.09,.3,.09,[1,1,1],3.14)}break;
case'bat':{const f=Math.sin(t*1.5)*.7;d('ball',0,0,0,.45,.45,.6,D);for(const i of [-1,1]){d('cone',i*.13,.32,.15,.13,.32,.1,c);d('cone',i*.65,f*.35,0,1.1,.9,.06,c,1.57,i*f,-i*1.57);d('ball',i*.1,.05,.32,.09,.09,.06,[1,.2,.2])}break}
case'mammoth':d('ball',0,0,0,1.5,1.3,1.6,c);d('ball',0,.25,.95,.9,.9,.8,D);for(let k=0;k<4;k++)d('ball',0,-k*.25,1.35+k*.1,.3,.35,.3,c);for(const i of [-1,1]){d('cone',i*.4,-.35,1.5,.2,1,.2,[1,.95,.85],1.2);d('ball',i*.65,.3,.8,.2,.9,.7,D)}break;
case'cross':d('box',0,0,0,2.2,.3,.1,c,0,.785);d('box',0,0,0,2.2,.3,.1,L,0,-.785);d('ring',0,0,0,2.4,1,2.4,c,1.57);break;
default:d('ball',0,0,0,1,1,1,c)}}
/* effects on enemies */
function status(e,st,dm){if(e.dead||!st||st==='none')return;const boss=e.boss?.4:1;
if(st==='burn'){e.dot=3;e.dotD=dm*.12;e.dotC=[1,.45,.1]}else if(st==='poison'){e.dot=5;e.dotD=dm*.08;e.dotC=[.6,1,.2];e.slow=3}else if(st==='bleed'){e.dot=2;e.dotD=dm*.16;e.dotC=[.9,.1,.15]}
else if(st==='freeze'){e.frz=2.2*boss;e.stun=Math.max(e.stun,e.frz)}else if(st==='shock'||st==='stun')e.stun=Math.max(e.stun,(st==='shock'?.9:1.4)*boss);else if(st==='slow')e.slow=4;else if(st==='weaken')e.weak=5;else if(st==='mark')e.mark=5;
else if(st==='launch'&&!e.boss){e.air=1;e.stun=Math.max(e.stun,1)}else if(st==='push'&&!e.boss){const d=Math.hypot(e.x-P.x,e.z-P.z)||1;e.x+=(e.x-P.x)/d*4;e.z+=(e.z-P.z)/d*4}
else if(st==='drain')P.hp=Math.min(maxHp(),P.hp+Math.min(maxHp()*.03,dm*.1))}
const task=(dur,tick,show,end)=>tasks.push({t:0,dur,tick,show,end});
const live=()=>ents.filter(e=>!e.dead),gy=(x,z)=>Math.max(groundAt(x,z),0);
function cast(shape,o){const{c,m,st,dm,big,a,e}=o,fx0=Math.sin(a),fz0=Math.cos(a),px=P.x,pz=P.z,py=P.y+1.3,tx=e?e.x:px+fx0*13,tz=e?e.z:pz+fz0*13;
const hit=(f,mult=1,extra={})=>{if(f.dead)return;hurt(f,dm*mult,extra);status(f,st,dm)};
const zone=(x,z,r,mult=1,done)=>{for(const f of live())if(Math.hypot(f.x-x,f.z-z)<r+f.scale*.5&&!(done&&done.has(f))){done&&done.add(f);hit(f,mult)}};
const boom=(x,y,z,r,mult=1)=>{fx.push({k:'dome',c,x,y,z,r,t:.35,l:.35});burst(x,y,z,c,14,r*2,.4);zone(x,z,r,mult)};
/* a flying model: path(p,dt) moves it, hits each enemy once */
const fly=(path,life,size,mult,r,pop)=>{const p={x:px,y:py,z:pz,a,done:new Set(),t:0};task(life,dt=>{const ox=p.x,oz=p.z;p.t+=dt;path(p,dt);p.a=Math.atan2(p.x-ox,p.z-oz);if(Math.random()<.5)burst(p.x,p.y,p.z,c,1,1,.25,.3,0);
for(const f of live())if(!p.done.has(f)&&Math.hypot(f.x-p.x,f.z-p.z)<r+f.scale*.5){p.done.add(f);if(pop){p.dead=true;boom(p.x,p.y,p.z,pop,mult);return false}hit(f,mult)}},()=>{if(!p.dead)piece(m,p.x,p.y,p.z,p.a,size*big,c)})};
const straight=(ang,sp=30)=>(p,dt)=>{p.x+=Math.sin(ang)*sp*dt;p.z+=Math.cos(ang)*sp*dt};
const falling=(x,z,delay,size,r,mult)=>{let y=26,done=false;task(delay+1.2,(dt,t)=>{if(t<delay||done)return;y-=34*dt;if(y<=gy(x,z)+.5){done=true;boom(x,gy(x,z)+.5,z,r,mult);crack(x,z,r);shake(.25);SFX.play('boom')}},t=>{if(!done&&t>=delay){piece(m,x,y,z,t*3,size*big,c);draw('ring',trs(x,gy(x,z)+.15,z),r*2,1,r*2,c,1,.6)}})};
switch(shape){
case'shot':fly(straight(a,28),1.5,2,2.2,2,6*big);break;
case'fan':for(let k=-3;k<=3;k++)fly(straight(a+k*.17,34),.9,.75,.55,1.2);break;
case'spiral':for(let k=0;k<3;k++)fly((p,dt)=>{const d=p.t*22,q=p.t*11+k*2.09;p.x=px+fx0*d+fz0*Math.cos(q)*1.8;p.z=pz+fz0*d-fx0*Math.cos(q)*1.8;p.y=py+Math.sin(q)*1.4},1.2,.9,.75,1.5);break;
case'boomerang':for(const s of [-1,1])fly((p,dt)=>{const q=p.t*2.6,d=Math.sin(q)*18,w=Math.sin(q*2)*4.5*s;p.x=px+(P.x-px)*p.t/1.2+fx0*d+fz0*w;p.z=pz+(P.z-pz)*p.t/1.2+fz0*d-fx0*w},1.2,1.3,1.1,1.8);break;
case'homing':for(let k=0;k<5;k++){let h=a+(k-2)*.9;fly((p,dt)=>{const f=live().sort((q,w)=>Math.hypot(q.x-p.x,q.z-p.z)-Math.hypot(w.x-p.x,w.z-p.z))[0];if(f){let d=Math.atan2(f.x-p.x,f.z-p.z)-h;d=Math.atan2(Math.sin(d),Math.cos(d));h+=clamp(d,-6*dt,6*dt)}p.x+=Math.sin(h)*22*dt;p.z+=Math.cos(h)*22*dt},2,.75,.7,1.2,2.5)}break;
case'lob':for(let k=-1;k<=1;k++){const x=tx+fz0*k*5,z=tz-fx0*k*5;let done=false;task(1,(dt,t)=>{if(t>.85&&!done){done=true;boom(x,gy(x,z)+.5,z,4.5*big,1);SFX.play('boom')}},t=>{const q=Math.min(1,t/.85);if(!done)piece(m,px+(x-px)*q,py+Math.sin(q*3.14)*9,pz+(z-pz)*q,a,1.3*big,c)})}break;
case'mines':{const L=[];for(let k=0;k<7;k++){const q=k/7*6.28;L.push({x:px+Math.sin(q)*7,z:pz+Math.cos(q)*7})}task(12,dt=>{for(const n of L)if(!n.off&&live().some(f=>Math.hypot(f.x-n.x,f.z-n.z)<3)){n.off=1;boom(n.x,gy(n.x,n.z)+.6,n.z,4.5*big,1.6);SFX.play('boom')}},t=>{for(const n of L)if(!n.off)piece(m,n.x,gy(n.x,n.z)+.6+Math.sin(t*4+n.x)*.15,n.z,t,.8,c)});break}
case'beam':{const done=new Set();task(.6,()=>{for(const f of live()){const dx=f.x-P.x,dz=f.z-P.z,d=dx*fx0+dz*fz0;if(d>0&&d<28&&Math.abs(dx*fz0-dz*fx0)<1.6*big+f.scale*.5&&!done.has(f)){done.add(f);hit(f,1.8)}}},t=>{const len=Math.min(28,t*120);for(let d=1.5;d<len;d+=2.6)piece(m,P.x+fx0*d,py,P.z+fz0*d,a,(d+2.6>=len?1.7:.8)*big,c,Math.min(1,(.6-t)*4))});shake(.3);break}
case'sweep':{const done=new Set();task(.7,(dt,t)=>{const q=a-1.4+t*4;for(const f of live()){const dx=f.x-P.x,dz=f.z-P.z;let d=Math.atan2(dx,dz)-q;if(!done.has(f)&&Math.hypot(dx,dz)<20&&Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))<.3){done.add(f);hit(f,1.7)}}},t=>{const q=a-1.4+t*4;for(let d=2.5;d<19;d+=2.5)piece(m,P.x+Math.sin(q)*d,py,P.z+Math.cos(q)*d,q,.9*big,c)});break}
case'cross':for(let k=0;k<8;k++)fly(straight(a+k*.785,26),.8,1.1,1,1.6);shake(.4);break;
case'cone':{let n=0;task(.9,(dt,t)=>{if(t>n*.18){n++;for(const f of live()){const dx=f.x-P.x,dz=f.z-P.z;let d=Math.atan2(dx,dz)-a;if(Math.hypot(dx,dz)<14&&Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))<.65)hit(f,.45)}}},t=>{for(let k=0;k<12;k++){const d=((t*20+k*1.7)%13)+1.5,q=a+Math.sin(k*2.4)*.55;piece(m,P.x+Math.sin(q)*d,py+Math.sin(k*5)*.7,P.z+Math.cos(q)*d,q,(.4+d*.06)*big,c)}});break}
case'erupt':for(let k=1;k<=8;k++){const x=px+fx0*k*3,z=pz+fz0*k*3;let done=false;task(k*.08+.6,(dt,t)=>{if(!done&&t>k*.08){done=true;zone(x,z,2.6*big,1.3);crack(x,z,2.5);burst(x,gy(x,z),z,c,10,5,.35);shake(.15)}},t=>{if(t>k*.08){const u=Math.sin(Math.min(1,(t-k*.08)/.6)*3.14);for(let j=0;j<3;j++)piece(m,x+Math.sin(j*2.1)*.9,gy(x,z)+u*(1.2+j*.5),z+Math.cos(j*2.1)*.9,j,(.9+k*.07)*big,c)}})}break;
case'wave':{const done=new Set();task(.8,(dt,t)=>{zone(px,pz,t*20,1.6,done)},t=>{const r=t*20;for(let k=0;k<16;k++){const q=k/16*6.28;piece(m,px+Math.sin(q)*r,gy(px,pz)+1,pz+Math.cos(q)*r,q,1*big,c,1-t)}});shake(.6);break}
case'vortex':{let n=0;task(2.6,(dt,t)=>{for(const f of live()){const d=Math.hypot(f.x-tx,f.z-tz);if(d<14&&!f.boss){f.x+=(tx-f.x)*dt*2;f.z+=(tz-f.z)*dt*2}}if(t>n*.4){n++;zone(tx,tz,5*big,.4)}},t=>{piece(m,tx,gy(tx,tz)+2.5,tz,t*4,2.2*big,c);for(let k=0;k<10;k++){const q=t*5+k*.63,r=10-((t*7+k)%9);draw('ball',trs(tx+Math.sin(q)*r,gy(tx,tz)+1+k*.15,tz+Math.cos(q)*r),.4,.4,.4,c,1)}},()=>boom(tx,gy(tx,tz)+1,tz,7*big,1.2));break}
case'tornado':{let n=0,x=px,z=pz;task(2.4,(dt,t)=>{x+=fx0*11*dt;z+=fz0*11*dt;for(const f of live())if(!f.boss&&Math.hypot(f.x-x,f.z-z)<5){f.x+=(x-f.x)*dt*4;f.z+=(z-f.z)*dt*4}if(t>n*.3){n++;zone(x,z,3.5*big,.4)}},t=>{for(let k=0;k<9;k++){const q=t*9+k*1.3,r=.4+k*.32;piece(m,x+Math.sin(q)*r,gy(x,z)+.6+k*.75,z+Math.cos(q)*r,q,(.5+k*.11)*big,c)}});break}
case'orbit':{let n=0;task(5,(dt,t)=>{if(t>n*.35){n++;for(let k=0;k<6;k++){const q=t*4+k*1.047;zone(P.x+Math.sin(q)*4.5,P.z+Math.cos(q)*4.5,1.2,.25)}}},t=>{for(let k=0;k<6;k++){const q=t*4+k*1.047;piece(m,P.x+Math.sin(q)*4.5,P.y+1.2,P.z+Math.cos(q)*4.5,q+1.57,1*big,c)}});break}
case'rain':for(let k=0;k<22;k++)falling(tx+rnd(-9,9),tz+rnd(-9,9),k*.09,1.1,3,.6);break;
case'meteor':falling(tx,tz,.25,6,12*big,3.2);ring(tx,gy(tx,tz),tz,c,12,1.2);break;
case'pillar':{let n=0;task(1.6,(dt,t)=>{if(t>.4+n*.25&&n<5){n++;zone(tx,tz,6*big,.7);shake(.3)}},t=>{if(t<.4){draw('ring',trs(tx,gy(tx,tz)+.1,tz,t*9),12,1,12,c,1);return}for(let k=0;k<7;k++)piece(m,tx+Math.sin(k*2+t*8)*1.5,gy(tx,tz)+1+((k*2+t*22)%14),tz+Math.cos(k*2+t*8)*1.5,t*5+k,2*big,c);draw('cyl',trs(tx,gy(tx,tz)+9,tz),4*big,18,4*big,c,1,.35)});break}
case'field':{let n=0;task(7,(dt,t)=>{if(t>n*.5){n++;zone(tx,tz,8*big,.22)}},t=>{draw('cyl',trs(tx,gy(tx,tz)+.08,tz),16*big,.1,16*big,c,.6,.75);for(let k=0;k<9;k++){const q=k*2.4,r=2+(k*3)%6;piece(m,tx+Math.sin(q)*r,gy(tx,tz)+.5+((t+k*.4)%1.6),tz+Math.cos(q)*r,q+t,.65,c)}});break}
case'cage':{task(3,(dt,t)=>{for(const f of live())if(Math.hypot(f.x-tx,f.z-tz)<6){f.stun=Math.max(f.stun,.2);if(t<.1)hit(f,.6)}},t=>{const r=6*Math.max(.6,1-t*.5);for(let k=0;k<12;k++){const q=k/12*6.28+t;for(let j=0;j<2;j++)piece(m,tx+Math.sin(q)*r,gy(tx,tz)+1+j*2.4,tz+Math.cos(q)*r,q+3.14,.9,c)}},()=>boom(tx,gy(tx,tz)+1.5,tz,7*big,1.6));break}
case'rush':{const done=new Set();P.inv=.6;setAct('dash');task(.5,dt=>{P.x+=fx0*44*dt;P.z+=fz0*44*dt;zone(P.x,P.z,3*big,1.5,done);burst(P.x,P.y+1,P.z,c,2,3,.35,.4,0)},()=>piece(m,P.x+fx0*2.2,P.y+1.2,P.z+fz0*2.2,a,2*big,c));break}
case'zigzag':{let n=0;P.inv=1;const L=[];task(.75,(dt,t)=>{if(t>n*.13&&n<5){n++;const s=n%2?1:-1,x=px+fx0*n*4.5+fz0*s*4,z=pz+fz0*n*4.5-fx0*s*4;L.push([x,z,P.x,P.z]);P.x=x;P.z=z;zone(x,z,5*big,.6);SFX.play('dash')}},()=>{for(const [x,z,ox,oz] of L)for(let k=0;k<=4;k++)piece(m,ox+(x-ox)*k/4,P.y+1.2,oz+(z-oz)*k/4,Math.atan2(x-ox,z-oz),.6,c)});break}
case'leap':{let done=false;P.inv=1.2;P.vy=20;P.jumps=2;setAct('flip');task(1.1,(dt,t)=>{if(t<.8){P.x+=(tx-P.x)*dt*3;P.z+=(tz-P.z)*dt*3}if(t>.45&&!done){P.vy-=90*dt;if(P.y<=gy(P.x,P.z)+.6){done=true;boom(P.x,P.y+.5,P.z,9*big,2.2);crack(P.x,P.z,8);shake(.8);SFX.play('boom')}}},()=>{if(!done)for(let k=0;k<3;k++)piece(m,P.x+Math.sin(T*9+k*2.1)*1.8,P.y+1,P.z+Math.cos(T*9+k*2.1)*1.8,T*9,1,c)});break}
case'flurry':{let n=0,q=null,qa=0;P.inv=1.4;task(1.2,(dt,t)=>{if(t>n*.14&&n<8){n++;const L=live().filter(f=>Math.hypot(f.x-px,f.z-pz)<22),f=L[n%(L.length||1)];const x=f?f.x:tx,z=f?f.z:tz;qa=n*2.4;burst(P.x,P.y+1,P.z,c,6,4);P.x=x-Math.sin(qa)*2.5;P.z=z-Math.cos(qa)*2.5;P.ry=qa;q=[x,z];if(f)hit(f,.45);setAct(n%2?'punch':'kick');SFX.play('hit')}},()=>{if(q)piece(m,q[0],P.y+1.4,q[1],qa,2*big,c)});break}
case'grab':{const L=live().filter(f=>Math.hypot(f.x-tx,f.z-tz)<8);let done=false;task(1,(dt,t)=>{for(const f of L){if(f.boss)continue;f.stun=.3;f.x+=(P.x+fx0*4-f.x)*dt*4;f.z+=(P.z+fz0*4-f.z)*dt*4;f.air=.6}if(t>.75&&!done){done=true;L.forEach(f=>hit(f,2.2));boom(P.x+fx0*4,gy(P.x,P.z)+.5,P.z+fz0*4,6,.4);crack(P.x+fx0*4,P.z+fz0*4,6);shake(.7)}},t=>{for(const f of L)if(!f.dead)piece(m,f.x,f.y+2+Math.sin(t*12),f.z,t*6,1.2,c)});break}
case'levitate':{const L=live().filter(f=>Math.hypot(f.x-px,f.z-pz)<16);let done=false;task(2.2,(dt,t)=>{if(t<1.7)for(const f of L){if(!f.boss){f.air=1;f.stun=.3}}else if(!done){done=true;L.forEach(f=>{f.air=0;hit(f,2.4);crack(f.x,f.z,3)});shake(.9);SFX.play('boom')}},t=>{for(const f of L)if(!f.dead){piece(m,f.x,f.y+(f.air?5.5:2.5),f.z,t*4,1.1,c);draw('ring',trs(f.x,gy(f.x,f.z)+.2,f.z,t*3),4,2,4,c,1)}});break}
case'turret':{let n=0;const x=px+fx0*3,z=pz+fz0*3;task(9,(dt,t)=>{if(t>n*.6){n++;const f=live().find(f=>Math.hypot(f.x-x,f.z-z)<20);if(f){let y=gy(x,z)+3,qx=x,qz=z,off=false;task(.8,dt=>{if(off)return false;const dx=f.x-qx,dz=f.z-qz,d=Math.hypot(dx,dz);if(d<1.5){off=true;hit(f,.45);burst(f.x,f.y+1,f.z,c,8,5)}else{qx+=dx/d*30*dt;qz+=dz/d*30*dt}},()=>!off&&piece(m,qx,y,qz,Math.atan2(f.x-qx,f.z-qz),.6,c))}}},t=>{draw('cyl',trs(x,gy(x,z)+1,z),.5,2,.5,DARK);piece(m,x,gy(x,z)+3+Math.sin(t*3)*.2,z,t*2,1.6,c)});break}
case'minions':{const L=[0,1,2,3].map(k=>({x:px+Math.sin(k*1.57)*2,z:pz+Math.cos(k*1.57)*2,a:0,cd:0}));task(8,dt=>{for(const u of L){u.cd-=dt;const f=live().sort((q,w)=>Math.hypot(q.x-u.x,q.z-u.z)-Math.hypot(w.x-u.x,w.z-u.z))[0];if(!f)continue;const dx=f.x-u.x,dz=f.z-u.z,d=Math.hypot(dx,dz);u.a=Math.atan2(dx,dz);if(d>2){u.x+=dx/d*9*dt;u.z+=dz/d*9*dt}else if(u.cd<=0){u.cd=.8;hit(f,.35)}}},t=>{for(const u of L)piece(m,u.x,gy(u.x,u.z)+1.2+Math.abs(Math.sin(t*6+u.a))*.4,u.z,u.a,1.1,c)});break}
case'shield':task(8,dt=>{P.inv=Math.max(P.inv,.1);for(const f of live())if(Math.hypot(f.x-P.x,f.z-P.z)<3.5&&!f.boss){hit(f,.4);const d=Math.hypot(f.x-P.x,f.z-P.z)||1;f.x+=(f.x-P.x)/d*3;f.z+=(f.z-P.z)/d*3}},t=>{for(let k=0;k<8;k++){const q=k*.785+t*2;piece(m,P.x+Math.sin(q)*2.2,P.y+.6+(k%3)*1,P.z+Math.cos(q)*2.2,q,.8,c)}});P.buff=8;break;
case'healzone':{let n=0;task(6,(dt,t)=>{if(t>n*.5){n++;if(Math.hypot(P.x-px,P.z-pz)<8){P.hp=Math.min(maxHp(),P.hp+maxHp()*.06);P.en=Math.min(maxEn(),P.en+5)}zone(px,pz,8,.15)}},t=>{draw('ring',trs(px,gy(px,pz)+.15,pz,t),16,2,16,c,1);for(let k=0;k<7;k++){const q=k*.9+t*.7;piece(m,px+Math.sin(q)*6,gy(px,pz)+.8+((t*1.5+k*.5)%3),pz+Math.cos(q)*6,q,.8,c)}});break}
case'stop':{const L=live().filter(f=>Math.hypot(f.x-px,f.z-pz)<24);L.forEach(f=>{f.stun=4;f.frz=4});let done=false;task(4,(dt,t)=>{if(t>3.7&&!done){done=true;L.forEach(f=>{hit(f,3);burst(f.x,f.y+1,f.z,c,16,9)});shake(.8);SFX.play('crit')}},t=>{draw('ball',trs(px,gy(px,pz),pz),48*Math.min(1,t*3),24*Math.min(1,t*3),48*Math.min(1,t*3),c,1,.1);for(const f of L)if(!f.dead)piece(m,f.x,f.y+3.6*f.scale,f.z,t,.9,c)});break}
case'chain':{const L=[];let from={x:px,z:pz,y:P.y};const used=new Set();for(let k=0;k<7;k++){const f=live().filter(f=>!used.has(f)&&Math.hypot(f.x-from.x,f.z-from.z)<18).sort((q,w)=>Math.hypot(q.x-from.x,q.z-from.z)-Math.hypot(w.x-from.x,w.z-from.z))[0];if(!f)break;used.add(f);L.push([from,f]);from=f}if(!L.length)L.push([from,{x:tx,z:tz,y:gy(tx,tz)}]);let n=0;task(.9,(dt,t)=>{if(n<L.length&&t>n*.1){const f=L[n++][1];f.hp&&hit(f,1.4)}},()=>{for(let i=0;i<n;i++){const [p,q]=L[i];for(let k=1;k<=5;k++)piece(m,p.x+(q.x-p.x)*k/5,p.y+1.3+Math.sin(k*9+T*20)*.3,p.z+(q.z-p.z)*k/5,Math.atan2(q.x-p.x,q.z-p.z),.65,c)}});break}
case'swap':{const x=P.x,z=P.z;if(e&&!e.boss){P.x=e.x;P.z=e.z;e.x=x;e.z=z;hit(e,2)}else{P.x=tx;P.z=tz;if(e)hit(e,2)}P.inv=.8;const nx=P.x,nz=P.z;zone(nx,nz,4,.8);task(.6,null,t=>{for(const [u,v] of [[x,z],[nx,nz]])piece(m,u,gy(u,v)+1.6,v,t*8,2*(1-t)*big+.4,c)});break}
case'wallline':for(let k=-4;k<=4;k++){const x=px+fx0*6+fz0*k*1.7,z=pz+fz0*6-fx0*k*1.7;zone(x,z,2,.5);task(5,dt=>{for(const f of live())if(!f.boss&&Math.hypot(f.x-x,f.z-z)<1.6){f.x+=fx0*dt*9;f.z+=fz0*dt*9}},t=>{const h=Math.min(1,t*5,(5-t)*2);for(let j=0;j<3;j++)piece(m,x,gy(x,z)+j*1.3*h+.4,z,a,1.3*h*big,c)})}crack(px+fx0*6,pz+fz0*6,7);break;
case'snipe':{let done=false;task(1.3,(dt,t)=>{if(t>1&&!done){done=true;if(e){tasks.length<60&&boom(e.x,e.y+1,e.z,5*big,2.6)}else boom(tx,gy(tx,tz)+1,tz,5*big,2.6);shake(.5);SFX.play('boom')}},t=>{const x=e?e.x:tx,z=e?e.z:tz,q=Math.max(.3,1-t);if(!done){for(let k=0;k<4;k++)piece(m,x+Math.sin(k*1.57+t*5)*q*7,gy(x,z)+2,z+Math.cos(k*1.57+t*5)*q*7,k*1.57+t*5,.9,c);draw('ring',trs(x,gy(x,z)+.2,z),q*12,2,q*12,c,1)}});break}
case'bounce':{let p={x:px,y:py,z:pz},f=e,n=0;const used=new Set();task(3,dt=>{if(!f||f.dead)f=live().find(q=>!used.has(q)&&Math.hypot(q.x-p.x,q.z-p.z)<20);const gx=f?f.x:tx,gz=f?f.z:tz,dx=gx-p.x,dz=gz-p.z,d=Math.hypot(dx,dz);if(d<1.2){if(!f)return false;used.add(f);hit(f,1);burst(f.x,f.y+1,f.z,c,10,6);f=null;if(++n>5)return false;return}p.x+=dx/d*30*dt;p.z+=dz/d*30*dt;p.y=py+Math.abs(Math.sin(d*.5))*2},t=>piece(m,p.x,p.y,p.z,t*9,1.5*big,c));break}
case'stomp':{let n=0;task(1.5,(dt,t)=>{if(t>n*.45&&n<3){const r=6+n*4;n++;zone(P.x,P.z,r*big,.75);ring(P.x,gy(P.x,P.z),P.z,c,r,.5);crack(P.x,P.z,r);shake(.6);SFX.play('boom');const x=P.x,z=P.z;task(.45,null,u=>{for(let k=0;k<8;k++){const q=k*.785+r;piece(m,x+Math.sin(q)*r,gy(x,z)+Math.sin(u*7)*2,z+Math.cos(q)*r,q,1*big,c)}})}},()=>{});break}
}}
function runTasks(dt){for(const k of [...tasks]){k.t+=dt;if((k.tick&&k.tick(dt,k.t)===false)||k.t>=k.dur){const i=tasks.indexOf(k);if(i>=0){tasks.splice(i,1);k.end&&k.end()}}}
for(const e of ents){if(e.dead)continue;e.frz=Math.max(0,(e.frz||0)-dt);e.slow=Math.max(0,(e.slow||0)-dt);e.weak=Math.max(0,(e.weak||0)-dt);e.mark=Math.max(0,(e.mark||0)-dt);e.air=Math.max(0,(e.air||0)-dt);
if(e.dot>0){e.dot-=dt;if((e.tickT=(e.tickT||0)-dt)<=0){e.tickT=.5;const d=Math.max(1,Math.round(e.dotD));e.hp-=d;floatText(e.x,e.y+2.6*e.scale,e.z,d,'#ff9d5c');burst(e.x,e.y+1,e.z,e.dotC,4,2,.2,.4);if(e.hp<=0)kill(e)}}}}
function skill(n){if(P.dead)return;const f=FRUITS[S.fruit];if(!f)return UI.toast('Eat a fruit first: Inventory or Fruit Broker');const sk=f.skills[n],spec=KIT[f.name].split(' ')[n].split(','),mas=mLv(f.name),req=[1,25,60,120][n];
if(mas<req&&!A.unlock)return UI.toast(sk.n+' needs '+f.name+' mastery '+req);if((P.cd[n]||0)>0)return;const cost=[12,18,26,40][n];if(P.en<cost)return UI.toast('Not enough energy');P.en-=cost;
P.cd[n]=[3,6,10,22][n]*(S.race==='Lumen'?.8:1);const aw=S.awake[f.name]||0,e=face(36);SFX.play(f.snd);setAct(n===3?'ult':'cast');UI.banner(sk.n,f.col);ring(P.x,P.y,P.z,f.c,2.5,.4);gainMastery(f.name);gainMastery(f.name);
if(spec[0]==='form'){P.form=A.longForm?9999:30;setAct('transform');SFX.play('transform');burst(P.x,P.y+1,P.z,f.c,60,14,.45,.9);ring(P.x,P.y,P.z,f.c,9,.8);crack(P.x,P.z,6);area(P.x,P.z,8,power('fruit')*2,{kb:6});shake(.8);return}
cast(spec[0],{c:f.c,m:spec[1],st:spec[2],a:P.ry,e,dm:power('fruit')*(1+f.rar*.18)*(1+n*.4)*(1+aw*.15)*(1+mas/600),big:(1+aw*.15)*(A.giantSkill?2:1)})}
