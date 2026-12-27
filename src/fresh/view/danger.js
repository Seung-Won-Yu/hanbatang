// Two shapes of danger that no stamped picture can draw, because they turn and open: breath in a fan, and a ring about to draw shut.
// They read as the baked ones do: crimson inside a pale rim, filling up until they land.
import {program} from './gl.js';
import {FLAT} from './lens.js';
const NOISE = `
    float hash(vec2 p){ p=fract(p*vec2(.1031,.103)); p+=dot(p,p.yx+33.3); return fract((p.x+p.y)*p.y); }
    float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }`;
const VERT = `
    layout(location=0) in vec2 a; uniform vec4 view; uniform vec3 spot; out vec2 q;
    void main(){ q=a*spot.z; gl_Position=vec4((spot.xy+q*vec2(1.,${FLAT.toFixed(5)})-view.xy)*view.zw,0.,1.); }`;
export function dangerous(gl) {
  const {p, at} = program(gl, VERT, `
    in vec2 q; out vec4 o; uniform vec4 how; uniform vec3 when; uniform float ring;${NOISE}
    void main(){
      float R=how.x, d=length(q), off=abs(mod(atan(q.y,q.x)-how.y+9.42478,6.28319)-3.14159), rough=(noise(q*.11)-.5)*7.;
      float side=ring>.5?1e4:(how.z-off)*max(d,14.), in_=min(R-d,side)+rough;
      float body=smoothstep(0.,3.,in_), rim=body*smoothstep(11.,5.,in_), full=smoothstep(R*when.x+4.,R*when.x-4.,d+rough), beat=.86+.14*sin(when.y*22.);
      if(ring>.5) full=smoothstep(R*(1.-when.x*.8)-4.,R*(1.-when.x*.8)+4.,d+rough);
      float flow=smoothstep(.62,.80,fract(d/54.-when.y*(ring>.5?-1.3:1.6)+.12*rough))*.22;
      vec4 c=vec4(.80,.045,.10,1.)*body*(.34+full*.34+flow*body);
      c+=vec4(1.,.16,.13,1.)*full*body*.12;
      c=mix(c,vec4(1.,.80,.70,1.)*beat,rim*.92);
      // The way out of the ring is the one place that is not red.
      if(ring>.5){ float gap=smoothstep(how.z+.05,how.z-.05,off), run_=smoothstep(.45,.75,fract(d/40.-when.y*1.6)); c=mix(c,vec4(1.,.86,.36,1.)*(.46+.44*run_)*smoothstep(10.,40.,d)*body,gap); }
      o=c*when.z;
    }`);
  // What is no longer a warning. Breath is a jet of fire from the mouth outwards; ground that has caught is one charred road with the heat showing through,
  // however many times it was lit: each round draws only what is nearest to it, and the joints between them are filled.
  const lit = program(gl, VERT, `
    in vec2 q; out vec4 o; uniform vec4 how; uniform vec4 link; uniform vec4 when; uniform vec2 base;${NOISE}
    float seg(vec2 p, vec2 b){ return length(p-b*clamp(dot(p,b)/max(dot(b,b),1.),0.,1.)); }
    vec4 fire(float h){ vec3 c=mix(vec3(.34,.03,.01),vec3(1.,.34,.04),smoothstep(.18,.48,h)); c=mix(c,vec3(1.,.80,.28),smoothstep(.50,.78,h)); c=mix(c,vec3(1.,.97,.82),smoothstep(.84,1.06,h)); return vec4(c,1.); }
    void main(){
      float R=how.x, d=length(q), t=when.y; vec2 w=q+base; vec4 c;
      if(how.z>0.){
        float turn=mod(atan(q.y,q.x)-how.y+9.42478,6.28319)-3.14159, n=noise(vec2(turn*7.,d*.022-t*4.6))*.62+noise(vec2(turn*19.+3.,d*.05-t*7.5))*.38;
        float in_=min(R-d,(how.z-abs(turn))*max(d,14.))+(n-.5)*22., body=smoothstep(0.,7.,in_), rim=body*smoothstep(12.,3.,in_);
        c=fire(n*1.05+.42-d/R*.50-abs(turn)/how.z*.16)*body*smoothstep(.10,.34,n+.32-d/R*.20);
        c=mix(c,vec4(1.,.16,.10,1.),rim*.75);
      } else {
        if(dot(link.xy,link.xy)>0.&&length(q-link.xy)<d||dot(link.zw,link.zw)>0.&&length(q-link.zw)<d) discard;
        float n=noise(w*.050)*.6+noise(w*.125)*.4, in_=R-min(seg(q,link.xy),seg(q,link.zw))+(n-.5)*13., body=smoothstep(0.,4.,in_), rim=body*smoothstep(12.,4.,in_), beat=.86+.14*sin(t*22.);
        if(when.x<1.){ float full=smoothstep(R*(1.-when.x)-5.,R*(1.-when.x)+5.,in_); c=mix(vec4(.80,.045,.10,1.)*body*(.34+full*.40),vec4(1.,.80,.70,1.)*beat,rim*.92); }
        else {
          float glow=noise(w*.036+vec2(t*.34,-t*.22))*.55+noise(w*.085-vec2(t*.5,t*.3))*.45, vein=smoothstep(.13,.0,abs(noise(w*.062+7.)-.5))*smoothstep(.30,.66,glow);
          c=vec4(.085,.018,.020,1.)*body*.86; c=mix(c,fire(.30+vein*.62)*body,max(vein*.95,smoothstep(.50,.86,glow)*.42)); c=mix(c,vec4(1.,.20,.09,1.)*(.80+.20*beat),rim*.85);
        }
      }
      o=c*when.z;
    }`);
  const vao = gl.createVertexArray(), vbo = gl.createBuffer();
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
  return {
    // `s` is a sign or a burning zone; y is where its middle is on the screen; k how full it is.
    draw(view, s, y, k, clock) {
      gl.useProgram(p);
      gl.uniform4fv(at.view, view); gl.uniform3f(at.spot, s.x, y, s.r * 1.06); gl.uniform4f(at.how, s.r, s.a, s.shape === 'noose' ? 0.42 : s.half, 0); gl.uniform3f(at.when, k, clock, s.kind ? Math.min(1, s.life * 3) * 0.8 : 1); gl.uniform1f(at.ring, s.shape === 'noose' ? 1 : 0);
      gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindVertexArray(null);
    },
    // `z` is a zone; `a` and `b` are the ones lit just before and just after it on the same road, if they touch.
    burn(view, z, y, clock, a, b) {
      const n = lit.at, [ax, ay, bx, by] = [a ? a.x - z.x : 0, a ? a.y - z.y : 0, b ? b.x - z.x : 0, b ? b.y - z.y : 0];
      gl.useProgram(lit.p);
      gl.uniform4fv(n.view, view); gl.uniform3f(n.spot, z.x, y, z.r * 1.1 + Math.max(Math.hypot(ax, ay), Math.hypot(bx, by)) / 2); gl.uniform4f(n.how, z.r, z.a || 0, z.fan ? z.half : 0, 0); gl.uniform4f(n.link, ax, ay, bx, by);
      gl.uniform4f(n.when, z.warn > 0 ? Math.min(0.999, 1 - z.warn / 0.8) : 1, clock, Math.min(1, z.life * 2.5), 0); gl.uniform2f(n.base, z.x, z.y);
      gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindVertexArray(null);
    },
  };
}
