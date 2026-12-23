'use strict';
/* Own tiny WebGL renderer + synthesized audio. No external libraries or files. */
const GFX=(()=>{
let gl,cv,prog,U={},meshes={},VP,cam=[0,0,0];
const vs=`attribute vec3 p,n;uniform mat4 vp,m;uniform mediump float wave;uniform float t;varying vec3 N,W;
void main(){vec4 w=m*vec4(p,1.);vec3 nn=mat3(m)*n;if(wave>0.){float a=w.x*.13+t*1.3,b=w.z*.17+t*1.7;w.y+=sin(a)*.3+sin(b)*.25;nn=vec3(-cos(a)*.12,1.,-cos(b)*.12);}
N=nn;W=w.xyz;gl_Position=vp*w;}`;
const fs=`precision mediump float;uniform vec3 col,sun,sky,eye,amb;uniform float emi,al,far,wave;varying vec3 N,W;
void main(){vec3 n=normalize(N),v=normalize(eye-W);float d=max(dot(n,sun),0.);d=mix(d,smoothstep(.15,.3,d)*.6+d*.4,.6);
float rim=pow(1.-max(dot(n,v),0.),3.);vec3 c=col*(amb*(.75+.25*n.y)+d*.75)+rim*sky*.3;
if(wave>0.){float s=pow(max(dot(reflect(-sun,n),v),0.),40.);c+=s*.7+rim*sky*.35;}
c=mix(c,col*1.25,emi);float f=clamp((length(eye-W)-far*.35)/(far*.65),0.,1.);gl_FragColor=vec4(mix(c,sky,f),al);}`;
function sh(t,s){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,35713))throw gl.getShaderInfoLog(o);return o}
function mesh(v,i){const b=gl.createBuffer(),e=gl.createBuffer();gl.bindBuffer(34962,b);gl.bufferData(34962,new Float32Array(v),35044);
gl.bindBuffer(34963,e);gl.bufferData(34963,new Uint16Array(i),35044);return{b,e,n:i.length}}
function revolve(profile,seg){const v=[],i=[],L=profile.length;for(let s=0;s<=seg;s++){const a=s/seg*Math.PI*2,c=Math.cos(a),q=Math.sin(a);
for(const [r,y,nr,ny] of profile)v.push(c*r,y,q*r,c*nr,ny,q*nr)}
for(let s=0;s<seg;s++)for(let k=0;k<L-1;k++){const a=s*L+k,b=a+L;i.push(a,a+1,b,b,a+1,b+1)}return mesh(v,i)}
function init(c){cv=c;gl=c.getContext('webgl',{antialias:true});prog=gl.createProgram();gl.attachShader(prog,sh(35633,vs));gl.attachShader(prog,sh(35632,fs));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,35714))throw gl.getProgramInfoLog(prog);gl.useProgram(prog);
for(const k of ['vp','m','col','sun','sky','eye','amb','emi','al','far','wave','t'])U[k]=gl.getUniformLocation(prog,k);
U.p=gl.getAttribLocation(prog,'p');U.n=gl.getAttribLocation(prog,'n');gl.enableVertexAttribArray(U.p);gl.enableVertexAttribArray(U.n);gl.enable(2929);
const sp=[];for(let k=0;k<=10;k++){const a=-Math.PI/2+k/10*Math.PI,c2=Math.cos(a),s=Math.sin(a);sp.push([c2*.5,s*.5,c2,s])}
meshes.ball=revolve(sp,14);
meshes.cyl=revolve([[0,-.5,0,-1],[.5,-.5,0,-1],[.5,-.5,1,0],[.5,.5,1,0],[.5,.5,0,1],[0,.5,0,1]],18);
meshes.cone=revolve([[0,-.5,0,-1],[.5,-.5,0,-1],[.5,-.5,.9,.45],[0,.5,.9,.45]],14);
meshes.limb=revolve([[0,-.5,0,-1],[.3,-.47,.6,-.8],[.45,-.36,1,-.2],[.5,.3,1,0],[.42,.45,.7,.7],[0,.5,0,1]],12);
meshes.ring=revolve([[.5,0,0,1],[.42,.04,0,1],[.36,0,0,1]],32);
const bv=[],bi=[];[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].forEach((n,f)=>{const u=n[0]?[0,1,0]:[1,0,0],w=[n[1]*u[2]-n[2]*u[1],n[2]*u[0]-n[0]*u[2],n[0]*u[1]-n[1]*u[0]];
for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]])bv.push(...[0,1,2].map(j=>(n[j]+a*u[j]+b*w[j])*.5),...n);const o=f*4;bi.push(o,o+1,o+2,o,o+2,o+3)});meshes.box=mesh(bv,bi);
const g=[],gi=[],N=70;for(let z=0;z<=N;z++)for(let x=0;x<=N;x++)g.push(x/N-.5,0,z/N-.5,0,1,0);
for(let z=0;z<N;z++)for(let x=0;x<N;x++){const a=z*(N+1)+x;gi.push(a,a+N+1,a+1,a+1,a+N+1,a+N+2)}meshes.grid=mesh(g,gi)}
/* matrices: column major */
function mul(a,b){const o=new Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o}
/* translate * rotY * rotX * rotZ */
function trs(x,y,z,ry=0,rx=0,rz=0){const cy=Math.cos(ry),sy=Math.sin(ry),cx=Math.cos(rx),sx=Math.sin(rx),cz=Math.cos(rz),s=Math.sin(rz);
return[cy*cz+sy*sx*s,cx*s,-sy*cz+cy*sx*s,0, -cy*s+sy*sx*cz,cx*cz,sy*s+cy*sx*cz,0, sy*cx,-sx,cy*cx,0, x,y,z,1]}
function draw(k,m,sx,sy,sz,col,emi=0,al=1){const g=meshes[k],s=[m[0]*sx,m[1]*sx,m[2]*sx,0,m[4]*sy,m[5]*sy,m[6]*sy,0,m[8]*sz,m[9]*sz,m[10]*sz,0,m[12],m[13],m[14],1];
gl.bindBuffer(34962,g.b);gl.bindBuffer(34963,g.e);gl.vertexAttribPointer(U.p,3,5126,false,24,0);gl.vertexAttribPointer(U.n,3,5126,false,24,12);
gl.uniformMatrix4fv(U.m,false,s);gl.uniform3fv(U.col,col);gl.uniform1f(U.emi,emi);gl.uniform1f(U.al,al);gl.uniform1f(U.wave,k==='grid'?1:0);gl.drawElements(4,g.n,5123,0)}
function begin(eye,at,env,t,scale){const w=Math.round(cv.clientWidth*scale),h=Math.round(cv.clientHeight*scale);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
gl.viewport(0,0,w,h);gl.clearColor(...env.sky,1);gl.clear(16640);gl.disable(3042);gl.depthMask(true);
const f=1/Math.tan(.55),nr=.3,fr=600,asp=w/h;let zx=eye[0]-at[0],zy=eye[1]-at[1],zz=eye[2]-at[2],l=Math.hypot(zx,zy,zz);zx/=l;zy/=l;zz/=l;
let xx=zz,xz=-zx;l=Math.hypot(xx,xz);xx/=l;xz/=l;const yx=zy*xz,yy=zz*xx-zx*xz,yz=-zy*xx;
const V=[xx,yx,zx,0,0,yy,zy,0,xz,yz,zz,0,-(xx*eye[0]+xz*eye[2]),-(yx*eye[0]+yy*eye[1]+yz*eye[2]),-(zx*eye[0]+zy*eye[1]+zz*eye[2]),1];
VP=mul([f/asp,0,0,0,0,f,0,0,0,0,(fr+nr)/(nr-fr),-1,0,0,2*fr*nr/(nr-fr),0],V);
gl.uniformMatrix4fv(U.vp,false,VP);gl.uniform3fv(U.sun,env.sun);gl.uniform3fv(U.sky,env.sky);gl.uniform3fv(U.amb,env.amb);gl.uniform3fv(U.eye,eye);gl.uniform1f(U.far,env.far);gl.uniform1f(U.t,t)}
function glow(){gl.enable(3042);gl.blendFunc(770,1);gl.depthMask(false)}
function project(x,y,z){const m=VP,w=m[3]*x+m[7]*y+m[11]*z+m[15];if(w<=0)return null;return[((m[0]*x+m[4]*y+m[8]*z+m[12])/w*.5+.5)*cv.clientWidth,(.5-(m[1]*x+m[5]*y+m[9]*z+m[13])/w*.5)*cv.clientHeight]}
return{init,draw,begin,glow,project,mul,trs}})();

const SFX=(()=>{
let ac,out,mus,noise,timer,step=0,mode='island',vol={sfx:.7,music:.35};
function start(){if(ac){ac.resume();return}ac=new (window.AudioContext||window.webkitAudioContext)();out=ac.createGain();mus=ac.createGain();out.connect(ac.destination);mus.connect(ac.destination);set(vol.sfx,vol.music);
noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;timer=setInterval(beat,220)}
function set(s,m){vol={sfx:s,music:m};if(ac){out.gain.value=s;mus.gain.value=m}}
function tone(f0,f1,d,type='sine',v=.3,delay=0,dest){if(!ac)return;const t=ac.currentTime+delay,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+d);
g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(v,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(dest||out);o.start(t);o.stop(t+d+.02)}
function hiss(f0,f1,d,v=.3,type='bandpass',delay=0,dest){if(!ac)return;const t=ac.currentTime+delay,s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noise;s.loop=true;f.type=type;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+d);
g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(f);f.connect(g);g.connect(dest||out);s.start(t);s.stop(t+d)}
const arp=(ns,type='triangle',v=.22,gap=.09)=>ns.forEach((n,i)=>tone(n,n,.22,type,v,i*gap));
const lib={click:()=>tone(900,600,.06,'square',.12),menu:()=>arp([520,780],'sine',.18,.05),notify:()=>arp([880,1320],'sine'),
punch:()=>{tone(160,50,.12,'sine',.6);hiss(900,200,.08,.3)},kick:()=>{tone(110,35,.18,'sine',.7);hiss(500,100,.12,.35)},
sword:()=>{hiss(6000,1500,.18,.3);tone(2400,1800,.12,'triangle',.08)},gun:()=>{hiss(4000,200,.2,.6,'lowpass');tone(200,40,.1,'square',.3)},reload:()=>{tone(300,300,.04,'square',.2);tone(450,450,.04,'square',.2,.2)},
boom:()=>{hiss(1800,60,.7,.8,'lowpass');tone(90,25,.6,'sine',.8)},hit:()=>{tone(240,90,.08,'square',.2)},crit:()=>{tone(700,120,.2,'sawtooth',.25);hiss(3000,500,.15,.3)},
dash:()=>hiss(300,3500,.22,.35),jump:()=>tone(240,520,.14,'sine',.2),land:()=>tone(120,50,.1,'sine',.35),splash:()=>hiss(2500,300,.4,.35,'lowpass'),
teleport:()=>{tone(200,2000,.3,'sine',.25);tone(2000,300,.3,'sine',.2,.2)},will:()=>{tone(60,200,.6,'sawtooth',.3);hiss(200,2500,.5,.25)},
transform:()=>{tone(50,400,1,'sawtooth',.35);hiss(100,5000,1,.3);arp([262,330,392,523],'square',.12,.18)},awaken:()=>arp([392,494,587,784,988,1175],'triangle',.3,.11),
pickup:()=>arp([660,880,1100]),drop:()=>tone(500,150,.25,'triangle',.3),eat:()=>{for(let i=0;i<3;i++)hiss(1200,600,.09,.4,'bandpass',i*.16)},spawn:()=>arp([1568,1318,1047,1568],'sine',.2,.12),
level:()=>arp([523,659,784,1047],'square',.14),win:()=>arp([523,523,659,784,1047,1319],'triangle',.3,.14),die:()=>arp([392,311,262,196],'sawtooth',.2,.2),coin:()=>arp([988,1319],'square',.1,.06),
spin:()=>tone(600,620,.04,'square',.15),
fire:()=>{hiss(500,2500,.4,.45);tone(120,60,.3,'sawtooth',.2)},ice:()=>{arp([2093,2637,3136],'sine',.15,.04);hiss(7000,3000,.3,.2,'highpass')},zap:()=>{for(let i=0;i<5;i++)tone(1500+Math.random()*2000,100,.05,'sawtooth',.2,i*.04)},
dark:()=>{tone(80,30,.6,'sawtooth',.4);hiss(400,80,.5,.3,'lowpass')},holy:()=>arp([784,988,1175,1568],'sine',.25,.04),beast:()=>{tone(180,55,.7,'sawtooth',.45);hiss(700,150,.6,.3)},tech:()=>{tone(300,1200,.15,'square',.2);tone(1200,200,.25,'square',.15,.15)}};
/* procedural music and ambience */
const songs={island:[[0,4,7,11,7,4],[262,.34,'triangle']],battle:[[0,0,7,5,0,10,7,3],[196,.3,'sawtooth']],boss:[[0,1,0,6,0,1,8,7],[131,.4,'sawtooth']]};
function beat(){if(!ac||ac.state!=='running')return;const [seq,[base,v,type]]=songs[mode],n=seq[step%seq.length]+[0,0,5,7][(step>>4)%4];const f=base*Math.pow(2,n/12);
if(mode!=='island'||step%2===0)tone(f,f,.3,type,v*.35,0,mus);if(step%8===0){tone(f/2,f/2,1.4,'sine',v*.5,0,mus);hiss(300,900,1.7,.09,'lowpass',0,mus)}
if(mode!=='island'&&step%2===0)tone(100,40,.12,'sine',.5,0,mus);if(mode==='island'&&step%37===9)arp([2400,2900,2600],'sine',.04,.07);step++}
return{start,set,play:n=>(lib[n]||lib.hit)(),music:m=>mode=m,suspend:()=>ac&&ac.suspend(),resume:()=>ac&&ac.resume()}})();
