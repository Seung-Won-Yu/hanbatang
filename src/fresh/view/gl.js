// The few WebGL2 pieces the picture needs.
export function program(gl, vert, frag) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, `#version 300 es\nprecision highp float;\n${src}`);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const at = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const {name} = gl.getActiveUniform(p, i); at[name] = gl.getUniformLocation(p, name); }
  return {p, at};
}
export function texture(gl, source, {mip = false, repeat = false, ready = false, w, h} = {}) { // `w` and `h`: room for more than `source`, which lies at the top; `refill` puts in the rest
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !ready); // `ready`: the colour is already multiplied
  if (h) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, source); }
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  if (mip) gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  return t;
}
export function refill(gl, t, source, top) { // `source`: its colour already multiplied. `shrink` comes after the last of them, for it goes over the whole sheet
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, top, gl.RGBA, gl.UNSIGNED_BYTE, source);
}
export function shrink(gl, t) { gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D); }
export function target(gl, w, h) {
  const t = texture(gl, new ImageData(4, 4)), f = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return {t, f, w, h};
}

// Quads in view space, drawn in the order they were added. Texture 0 is the table sheet, 1 the hero, 2 the painted dabs, 3 fire, light and smoke.
const MOST = 9000;
export function quads(gl) {
  const {p, at} = program(gl, `
    layout(location=0) in vec2 a; layout(location=1) in vec2 uv; layout(location=2) in vec4 tint; layout(location=3) in vec4 how;
    uniform vec4 view; out vec2 vuv; out vec4 vtint; flat out vec4 vhow;
    void main(){ vuv=uv; vtint=tint; vhow=how; gl_Position=vec4((a-view.xy)*view.zw,0.,1.); }`, `
    in vec2 vuv; in vec4 vtint; flat in vec4 vhow; uniform sampler2D s0,s1,s2,s3; out vec4 o;
    void main(){
      int k=int(vhow.x*255.+.5); vec4 c=k==0?texture(s0,vuv,-.6):k==1?texture(s1,vuv,-.6):k==2?texture(s2,vuv):texture(s3,vuv,-.4);
      vec3 rgb=mix(c.rgb*vtint.rgb,vec3(1.,.96,.86)*c.a,vhow.y);
      o=vec4(rgb,c.a*(1.-vhow.z))*vtint.a;
    }`);
  const buf = new ArrayBuffer(MOST * 4 * 24), f = new Float32Array(buf), u = new Uint32Array(buf), vao = gl.createVertexArray(), vbo = gl.createBuffer(), ibo = gl.createBuffer(), index = new Uint16Array(MOST * 6);
  for (let i = 0; i < MOST; i++) index.set([0, 1, 2, 0, 2, 3].map(k => i * 4 + k), i * 6);
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
  gl.bufferData(gl.ARRAY_BUFFER, buf.byteLength, gl.DYNAMIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
  [[2, gl.FLOAT, false, 0], [2, gl.FLOAT, false, 8], [4, gl.UNSIGNED_BYTE, true, 16], [4, gl.UNSIGNED_BYTE, true, 20]].forEach(([n, type, norm, off], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, type, norm, 24, off); });
  gl.bindVertexArray(null);
  let n = 0;
  const q = {
    count: 0,
    // Corner offsets are given already turned: (x,y) is where the picture's anchor lands.
    add(tex, x, y, x0, y0, x1, y1, cos, sin, u0, v0, u1, v1, rgba, flash = 0, glow = 0) {
      if (n >= MOST) return;
      let i = n++ * 24;
      const how = tex | (flash * 255) << 8 | (glow * 255) << 16;
      for (let k = 0; k < 4; k++) {
        const px = k === 0 || k === 3 ? x0 : x1, py = k < 2 ? y0 : y1;
        f[i] = x + px * cos - py * sin; f[i + 1] = y + px * sin + py * cos;
        f[i + 2] = k === 0 || k === 3 ? u0 : u1; f[i + 3] = k < 2 ? v0 : v1;
        u[i + 4] = rgba; u[i + 5] = how;
        i += 6;
      }
    },
    // The same between any four corners, given round the edge, with a colour at each end: joined end to end these make one unbroken band.
    span(tex, corners, u0, v0, u1, v1, from, to, flash = 0, glow = 0) {
      if (n >= MOST) return;
      let i = n++ * 24;
      const how = tex | (flash * 255) << 8 | (glow * 255) << 16;
      for (let k = 0; k < 4; k++) {
        f[i] = corners[k * 2]; f[i + 1] = corners[k * 2 + 1];
        f[i + 2] = k === 0 || k === 3 ? u0 : u1; f[i + 3] = k < 2 ? v0 : v1;
        u[i + 4] = k === 0 || k === 3 ? from : to; u[i + 5] = how;
        i += 6;
      }
    },
    flush(view, textures) {
      q.count += n;
      if (!n) return;
      gl.useProgram(p);
      textures.forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(at[`s${i}`], i); });
      gl.uniform4fv(at.view, view);
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Uint8Array(buf, 0, n * 96));
      gl.drawElements(gl.TRIANGLES, n * 6, gl.UNSIGNED_SHORT, 0);
      gl.bindVertexArray(null);
      n = 0;
    },
  };
  return q;
}
export const rgba = (r, g, b, a = 1) => ((a * 255) << 24 | (b * 255) << 16 | (g * 255) << 8 | r * 255) >>> 0;
export const hex = (h, a = 1) => { const v = parseInt(h.slice(1), 16); return ((a * 255) << 24 | (v & 255) << 16 | (v & 0xff00) | v >> 16) >>> 0; };
