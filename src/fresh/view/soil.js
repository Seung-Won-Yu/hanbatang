// The ground: one height field, one picture of what lies on it, and a pair of greens (or browns) for every quarter.
import {FLAT, RISE} from './lens.js';
const TURF = [
  [.235, .265, .165], [.365, .360, .200], // the market: dry straw
  [.175, .300, .140], [.355, .420, .165], // ginkgo hill: gold in the green
  [.070, .225, .205], [.140, .335, .265], // the bamboo
  [.105, .205, .220], [.255, .335, .300], // the reeds: wet, blue underneath
  [.150, .225, .175], [.335, .375, .265], // the old temple: moss
  [.200, .275, .175], [.430, .430, .250], // the levee: warm bank grass
  [.165, .140, .165], [.300, .255, .275], // the broken wall: ash gone cold, so that fire is the only thing here the colour of fire
  [.235, .200, .195], [.405, .350, .315], // the split paddies: clay with the red gone out of it
  [.215, .220, .235], [.440, .435, .415], // the silver ridge
];
// What the night itself looks like in each village: the mist at the edge, and the light that falls where no lamp does.
export const AIR = [
  {haze: [.115, .165, .215], sky: [0.44, 0.50, 0.62]},
  {haze: [.105, .185, .215], sky: [0.42, 0.53, 0.63]},
  {haze: [.150, .115, .150], sky: [0.50, 0.49, 0.58]},
];
export const LAND_VERT = `
  layout(location=0) in vec4 a; uniform vec4 view; uniform float n,cell; out vec2 w; out vec3 s;
  void main(){ float i=mod(float(gl_VertexID),n), j=floor(float(gl_VertexID)/n); w=vec2(i,j)*cell; s=a.yzw;
    vec2 p=vec2(w.x,w.y*${FLAT.toFixed(5)}-a.x*${RISE.toFixed(5)}); gl_Position=vec4((p-view.xy)*view.zw,0.,1.); }`;
export const LAND_FRAG = `
  in vec2 w; in vec3 s; out vec4 o; uniform sampler2D spill; uniform float size,cell,time,fine,dry; uniform vec3 hub,order,haze,turf_[18];
  float hash(vec2 p){ p=fract(p*vec2(.1031,.103)); p+=dot(p,p.yx+33.3); return fract((p.x+p.y)*p.y); }
  float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
  vec3 leaf(vec2 p, float many){ vec2 i=floor(p), f=fract(p)-.5; float h=hash(i), a=h*40.; f-=(vec2(hash(i+3.1),hash(i+7.7))-.5)*.5; f=mat2(cos(a),-sin(a),sin(a),cos(a))*f;
    float r=length(f), t=atan(f.x,f.y), on=step(hash(i+1.7),many)*smoothstep(.40,.36,r+.10*abs(t)*.55)*smoothstep(1.35,1.2,abs(t)); return vec3(on, .72+.5*hash(i+5.5)-.25*abs(t)*.4, h); }
  vec4 wet(vec2 p){ return texture(spill,(p/cell+.5)/(size/cell+1.)); }
  // Each quarter has its own grass: a shaded tone and a lit one, by its number in rules/towns.js.
  vec3 turf(float k, float broad){ int i=int(k+.5)*2; return mix(turf_[i],turf_[i+1],broad); }
  void main(){
    float edge=min(min(w.x,w.y),min(size-w.x,size-w.y));
    vec2 out_=w-hub.xy; float far=length(out_), turn=mod((atan(out_.y,out_.x)+.24*sin(far*.0019+1.)+.1*sin(far*.0053)-hub.z)/6.2831853*3.+6.,3.);
    float here=floor(turn), off=fract(turn), rim=min(off,1.-off)*far*2.0944, there=mod(here+(off>.5?1.:2.),3.);
    float kh=here<.5?order.x:here<1.5?order.y:order.z, kt=there<.5?order.x:there<1.5?order.y:order.z;
    vec2 g=s.xy; vec4 q=wet(w); float e=7., rough=(noise(w*.06)-.5)*.30+(noise(w*.19)-.5)*.12;
    // Grass: broad drifts of tone, then blades that lean downhill, then a few flowers.
    float broad=noise(w*.0052)*.6+noise(w*.014+7.)*.4, mid=noise(w*.045);
    float tone=smoothstep(.25,.75,broad), seam=.5-.5*smoothstep(0.,130.,rim+(noise(w*.02+5.)-.5)*110.);
    vec3 col=mix(turf(kh,tone),turf(kt,tone),seam);
    col=mix(col,col*vec3(1.32,1.16,.86),smoothstep(.60,.82,noise(w*.0085+31.))*.5);
    float blades=noise(vec2(w.x*.42+noise(w*.05)*5.,w.y*.085))*.6+noise(vec2(w.x*.9,w.y*.16+3.))*.4;
    col*=.80+.20*mid+(blades-.5)*.46*fine;
    vec2 fc=floor(w/26.), ff=fract(w/26.)-.5; float fh=hash(fc); ff-=(vec2(hash(fc+2.),hash(fc+5.))-.5)*.7;
    float bloom=step(.955,fh)*smoothstep(.115,.07,length(ff)); col=mix(col,fh>.98?vec3(.95,.80,.42):vec3(.80,.86,.92),bloom*.85);
    // Trodden earth
    float path=smoothstep(.34,.60,q.w+rough*.9); vec3 earth=mix(vec3(.470,.345,.225),vec3(.590,.455,.310),noise(w*.03))*(.86+.13*noise(mat2(.8,.6,-.6,.8)*w*.21)+.11*noise(mat2(.5,-.87,.87,.5)*w*.47+9.));
    vec2 pc=floor(w/17.), pf=fract(w/17.)-.5; pf-=(vec2(hash(pc+4.),hash(pc+8.))-.5)*.6; float peb=step(.80,hash(pc+1.))*smoothstep(.20,.12,length(pf*vec2(1.,1.3)))*fine; earth=mix(earth,vec3(.62,.56,.47)*(.8+.4*hash(pc)),peb*.7); col=mix(col,earth,path*.92); col*=1.-.20*smoothstep(.20,.36,q.w+rough*.9)*(1.-path);
    vec4 lx=wet(w+vec2(e,0))-wet(w-vec2(e,0)), ly=wet(w+vec2(0,e))-wet(w-vec2(0,e));
    vec3 L=normalize(vec3(-.55,-.42,.72)), H=normalize(L+vec3(0.,.55,.83));
    float wa=smoothstep(.40,.47,q.z+rough*.8), mu=smoothstep(.40,.46,q.y+rough);
    float rimm=smoothstep(.72,.42,q.y+rough);
    vec2 g2=g; g2+=vec2(lx.y,ly.y)*-1.1*mu*rimm - vec2(lx.z,ly.z)*-.5*wa;
    g2+=(vec2(noise(w*.055+time*.5),noise(w*.055+9.-time*.4))-.5)*mu*.12;
    // Water is drawn as a painter would: long brush strokes lying across it that slide past each other, never patches.
    float drift=noise(w*.021+vec2(time*.10,0.))*9., s1=noise(vec2(w.x*.017+time*.22,w.y*.115+drift*.32)), s2=noise(vec2(w.x*.031-time*.17+9.,w.y*.21-drift*.4)), crest=smoothstep(.050,.0,abs(s1-.52))*smoothstep(.30,.62,s2)+.6*smoothstep(.040,.0,abs(s2-.60))*smoothstep(.62,.40,s1);
    float lip=smoothstep(.30,.42,q.z+rough*.8)*(1.-wa); col=mix(col,vec3(.42,.43,.38)*(.8+.4*noise(w*.2)),lip*.75);
    col=mix(col,mix(vec3(.215,.470,.560),vec3(.105,.290,.430),smoothstep(.45,.85,q.z))*(.88+.24*s1)+vec3(.20,.34,.38)*crest*(.45+.55*fine),wa);
    col=mix(col,mix(vec3(.225,.150,.105),vec3(.135,.085,.065),smoothstep(.5,.9,q.y)),mu*.96);
    vec3 n=normalize(vec3(-g2*1.7,1.)); float d=max(dot(n,L),0.)/L.z;
    float shade=mix(.38,1.,d); shade=mix(shade,shade*shade,.35);
    col*=shade*(1.+clamp(s.z,-1.,1.)*.55);
    // Ginkgo leaves lie on top, thick in the middle of the drift.
    if(q.x>.06){ float many=smoothstep(.16,.86,q.x+rough*.6+(noise(w*.017+3.)-.5)*.75*(1.-q.x*.4)); col*=1.-.30*many;
      for(int k=0;k<3;k++){ float z=float(k); vec3 l=leaf(w/(13.-z*1.6)+z*17.3,many*(.72+.2*z)); vec3 c=mix(vec3(.93,.60,.07),vec3(1.,.83,.24),l.z)*l.y; col=mix(col,c*(.62+.38*shade),l.x); } }
    vec3 ns=normalize(vec3(-g2*1.35,1.)); float hl=max(dot(ns,H),0.);
    col+=vec3(.80,.90,1.)*(pow(hl,90.)*wa*.35+pow(hl,60.)*mu*.40*(1.-dry));
    // The hills end in mist.
    float mist=smoothstep(215.,60.,edge+90.*(noise(w*.007+time*.02)-.5))*.92;
    o=vec4(mix(col*vec3(1.20,1.17,1.12),haze,mist),1.);
  }`;
export const turf = new Float32Array(TURF.flat());
