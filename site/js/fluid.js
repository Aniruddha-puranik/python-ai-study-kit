// The teal liquid behind every page. A real but tiny fluid simulation (about 160 x 90 cells), so it stays cheap on phones.
// Our own code. The idea comes from Liquid Ether on reactbits.dev.
const VS = `#version 300 es
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}`;
const HEAD = `#version 300 es
precision highp float;uniform sampler2D S,P;uniform vec2 px;uniform float asp,dt;out vec4 o;
#define uv (gl_FragCoord.xy*px)
`;
const FS = {
  // Carry everything along with the flow, then add the pushes (a = from.xy to.xy, b = push.xy ink size). Heights are 1, widths are asp.
  move: `uniform vec4 a[3],b[3];void main(){vec2 v=texture(S,uv).xy;vec4 c=texture(S,uv-dt*v/vec2(asp,1));c.xy*=exp(-dt*.55);c.z*=exp(-dt*.16);
vec2 q=uv*vec2(asp,1);for(int i=0;i<3;i++){vec2 d=a[i].zw-a[i].xy;float t=clamp(dot(q-a[i].xy,d)/max(dot(d,d),1e-6),0.,1.);float g=exp(-dot(q-a[i].xy-d*t,q-a[i].xy-d*t)/(b[i].w*b[i].w));c.xy+=b[i].xy*g;c.z=min(1.3,c.z+b[i].z*g);}
vec2 e=min(uv,1.-uv)*vec2(asp,1);c.xy*=smoothstep(0.,.04,min(e.x,e.y));o=c;}`,
  div: `void main(){vec2 x=vec2(px.x,0),y=vec2(0,px.y);float d=.5*(texture(S,uv+x).x-texture(S,uv-x).x+texture(S,uv+y).y-texture(S,uv-y).y);o=vec4(texture(P,uv).x*.8,d,0,1);}`,
  press: `void main(){vec2 x=vec2(px.x,0),y=vec2(0,px.y);vec4 c=texture(P,uv);o=vec4((texture(P,uv+x).x+texture(P,uv-x).x+texture(P,uv+y).x+texture(P,uv-y).x-c.y)*.25,c.y,0,1);}`,
  fix: `void main(){vec2 x=vec2(px.x,0),y=vec2(0,px.y);vec4 c=texture(S,uv);c.xy-=.5*vec2(texture(P,uv+x).x-texture(P,uv-x).x,texture(P,uv+y).x-texture(P,uv-y).x);o=c;}`,
  // The colour never goes past "ink", so text on top always keeps its contrast.
  show: `uniform vec3 base,ink;uniform float amt;uniform vec2 cell;
float I(vec2 p){vec2 x=vec2(cell.x,0),y=vec2(0,cell.y);return (texture(S,p).z*2.+texture(S,p+x).z+texture(S,p-x).z+texture(S,p+y).z+texture(S,p-y).z)/6.;}
void main(){float d=I(uv);vec2 g=vec2(I(uv+vec2(cell.x*2.,0))-I(uv-vec2(cell.x*2.,0)),I(uv+vec2(0,cell.y*2.))-I(uv-vec2(0,cell.y*2.)));
float body=smoothstep(.04,.85,d)*.8,rim=smoothstep(.02,.2,length(g))*(.5+.5*dot(normalize(g+1e-5),vec2(.6,-.8)));
float m=clamp(body+rim*.35,0.,1.)*amt,n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;o=vec4(mix(base,ink,m)+n/255.,1);}`,
};
export function fluid(canvas, colours, still) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
  if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return null;
  const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = {}; for (const k in FS) { const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, HEAD + FS[k])); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); const u = {}; prog[k] = { p, u: n => u[n] ??= gl.getUniformLocation(p, n) }; }
  gl.bindVertexArray(gl.createVertexArray());
  let W, H, asp, A, B, PA, PB, amt = 1, want = 1, raf = 0, last = 0, t = Math.random() * 60, awake = 0, held = false, dead = false, warm = 0, from = null, to = null;
  const tex = () => { const x = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, W, H, 0, gl.RGBA, gl.HALF_FLOAT, null); for (const [k, v] of [['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl[v]); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, x, 0); return { x, f }; };
  const free = q => { if (q) { gl.deleteTexture(q.x); gl.deleteFramebuffer(q.f); } };
  const pass = (k, out, w, h, set) => { const { p, u } = prog[k]; gl.useProgram(p); gl.bindFramebuffer(gl.FRAMEBUFFER, out); gl.viewport(0, 0, w, h); gl.uniform2f(u('px'), 1 / w, 1 / h); gl.uniform1f(u('asp'), asp); gl.uniform1i(u('S'), 0); gl.uniform1i(u('P'), 1); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A.x); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, PA.x); set?.(u); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  // Two slow swimmers keep the liquid alive when nobody touches it.
  const swim = (i, s) => [asp * (.5 + .46 * Math.sin(s * (.23 + i * .07) + i * 2.6)), .5 + .42 * Math.sin(s * (.31 - i * .09) + i * 1.3 + .7)];
  function step(dt) {
    const a = [], b = [];
    for (let i = 0; i < 2; i++) { const p = swim(i, t), q = swim(i, t + dt); a.push(...p, ...q); b.push((q[0] - p[0]) * 1.5, (q[1] - p[1]) * 1.5, dt * .5, .15); }
    if (from && to) { const c = v => Math.max(-.35, Math.min(.35, v)); a.push(...from, ...to); b.push(c((to[0] - from[0]) * 2.2), c((to[1] - from[1]) * 2.2), Math.min(.12, Math.hypot(to[0] - from[0], to[1] - from[1]) * 1.6), .07); from = to; to = null; } else { a.push(0, 0, 0, 0); b.push(0, 0, 0, 1); }
    t += dt;
    pass('move', B.f, W, H, u => { gl.uniform1f(u('dt'), dt); gl.uniform4fv(u('a'), a); gl.uniform4fv(u('b'), b); }); [A, B] = [B, A];
    pass('div', PB.f, W, H); [PA, PB] = [PB, PA];
    for (let i = 0; i < 12; i++) { pass('press', PB.f, W, H); [PA, PB] = [PB, PA]; }
    pass('fix', B.f, W, H); [A, B] = [B, A];
  }
  const show = () => { const c = colours(); pass('show', null, canvas.width, canvas.height, u => { gl.uniform3fv(u('base'), c[0]); gl.uniform3fv(u('ink'), c[1]); gl.uniform1f(u('amt'), amt); gl.uniform2f(u('cell'), 1 / W, 1 / H); }); };
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h || dead) return;
    canvas.width = Math.round(w / 2); canvas.height = Math.round(h / 2); asp = w / h;
    const nw = Math.round(Math.sqrt(14400 * asp)), nh = Math.round(14400 / nw);
    if (nw !== W || nh !== H) { [A, B, PA, PB].forEach(free); W = nw; H = nh; A = tex(); B = tex(); PA = tex(); PB = tex(); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('no float target'); warm = 150; if (still()) { while (warm-- > 0) step(.05); canvas.style.opacity = 1; } }
    show(); wake();
  }
  // 30 frames a second, and it rests 20 seconds after the last touch to save battery.
  const frame = now => { raf = 0; if (dead || held || still() || document.hidden || now > awake) return; raf = requestAnimationFrame(frame); if (now - last < 31) return; const dt = Math.min(.05, (now - last) / 1000); last = now; amt += (want - amt) * .06; if (warm > 0) { for (let i = 0; i < 6; i++) step(.05); warm -= 6; if (warm <= 0) canvas.style.opacity = 1; } step(dt); show(); };
  const wake = () => { awake = performance.now() + 20000; if (!raf && !dead && !held && !still() && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  addEventListener('pointermove', e => { const p = [e.clientX / innerHeight, 1 - e.clientY / innerHeight]; from ??= p; to = p; wake(); }, { passive: true });
  addEventListener('pointerdown', e => { from = [e.clientX / innerHeight, 1 - e.clientY / innerHeight]; to = null; wake(); }, { passive: true });
  addEventListener('scroll', wake, { passive: true }); addEventListener('keydown', wake); document.addEventListener('visibilitychange', wake);
  canvas.addEventListener('webglcontextlost', () => { dead = true; canvas.remove(); });
  let rt; new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(size, 120); }).observe(canvas); size();
  return { wake, level(v) { want = v; if (still()) { amt = v; show(); } else wake(); }, paint() { if (!dead) show(); }, hold(v) { held = v; wake(); } };
}
