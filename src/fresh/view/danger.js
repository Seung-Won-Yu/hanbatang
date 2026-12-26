// Two shapes of danger that no stamped picture can draw, because they turn and open: breath in a fan, and a ring about to draw shut.
// They read as the baked ones do: crimson inside a pale rim, filling up until they land.
import {program} from './gl.js';
const FLAT = Math.sin(50 * Math.PI / 180);
export function dangerous(gl) {
  const {p, at} = program(gl, `
    layout(location=0) in vec2 a; uniform vec4 view; uniform vec3 spot; out vec2 q;
    void main(){ q=a*spot.z; gl_Position=vec4((spot.xy+q*vec2(1.,${FLAT.toFixed(5)})-view.xy)*view.zw,0.,1.); }`, `
    in vec2 q; out vec4 o; uniform vec4 how; uniform vec3 when; uniform float ring;
    float hash(vec2 p){ p=fract(p*vec2(.1031,.103)); p+=dot(p,p.yx+33.3); return fract((p.x+p.y)*p.y); }
    float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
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
  const vao = gl.createVertexArray(), vbo = gl.createBuffer();
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
  return {
    // `s` is a sign or a burning zone; y is where its middle is on the screen; k how full it is.
    draw(view, s, y, k, clock) {
      gl.useProgram(p);
      gl.uniform4fv(at.view, view); gl.uniform3f(at.spot, s.x, y, s.r * 1.06); gl.uniform4f(at.how, s.r, s.a, s.shape === 'noose' ? 0.42 : s.half, 0); gl.uniform3f(at.when, k, clock, s.kind ? Math.min(1, s.life * 3) * 0.8 : 1); gl.uniform1f(at.ring, s.shape === 'noose' ? 1 : 0);
      gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindVertexArray(null);
    },
  };
}
