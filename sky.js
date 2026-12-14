// Additive light only. The landscape is an ordinary, independent picture.
const fragment = `
precision highp float;
varying vec2 uv;
uniform float t;
uniform vec2 eye;
float hash(vec2 p) {
  vec3 v = fract(vec3(p.xyx) * vec3(.1031,.1030,.0973));
  v += dot(v, v.yzx + 33.33);
  return fract((v.x + v.y) * v.z);
}
float noise(vec2 p) {
  vec2 a = floor(p), b = fract(p);
  b = b*b*(3.0-2.0*b);
  return mix(mix(hash(a),hash(a+vec2(1.,0.)),b.x),
             mix(hash(a+vec2(0.,1.)),hash(a+vec2(1.)),b.x),b.y);
}
void main() {
  vec2 p = vec2(uv.x,1.0-uv.y);
  vec3 c=vec3(0.);
  if (p.y < .62) {
    // Light filaments move along a pair of slowly changing magnetic arcs.
    vec2 q=p+eye*vec2(.009,.012);
    for (int i=0;i<2;i++) {
      float k=float(i);
      float x=q.x + q.y*(q.x-.52)*.24;
      float w=x*.93 + .022*sin(t*.45+x*12.+k*2.);
      float a=.14 + 1.46*pow(abs(w-.486),1.65)
        + .045*sin(w*9.4+t*.25+k*.7) + .029*sin(19.*w-t*.39)
        + .024*noise(vec2(w*26.,t*.24)) - .09*k;
      float d=a-q.y;
      float f=noise(vec2(75.*w+t,t*.35))*.5 + noise(vec2(w*211.-t,t*.2))*.21;
      float ray=exp(-abs(d)*9.)*smoothstep(-.054,.01,d);
      ray*=f*(.38+.54*noise(vec2(w*6.,t*.23+k)));
      c+=ray*mix(vec3(.39,.23,.95),vec3(.12,1.,.82),smoothstep(.17,.85,w))*.64;
    }
    vec2 st=p*vec2(138.,77.);
    float v=hash(floor(st));
    float glint=1.-smoothstep(.016,.115,length(fract(st)-.5));
    c+=glint*step(.947,v)*(.4+.38*sin(t*1.45+v*712.))*(1.-smoothstep(.18,.45,p.y));
    c*=1.-smoothstep(.43,.565,p.y);
  } else if (p.y>.76) {
    float y=p.y-.76;
    float n=noise(vec2(p.x*68.+t*.25,y*280.-t*1.2));
    float l=exp(-abs(p.x-.834)*17.)+.7*exp(-abs(p.x-.33)*20.);
    c+=vec3(.33,.85,.99)*l*smoothstep(.64,.95,n)*.42*smoothstep(.0,.06,y);
  }
  gl_FragColor=vec4(c,1.);
}`
export function startAurora(canvas) {
  const gl = canvas.getContext('webgl', {
    alpha: false,
    antialias: false,
    depth: false,
    powerPreference: 'low-power',
  })
  if (!gl) return () => {}
  const program = gl.createProgram()
  for (const [kind, source] of [
    [
      gl.VERTEX_SHADER,
      'attribute vec2 p; varying vec2 uv; void main(){uv=(p+1.)*.5; gl_Position=vec4(p,0.,1.);}',
    ],
    [gl.FRAGMENT_SHADER, fragment],
  ]) {
    const shader = gl.createShader(kind)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return () => {}
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return () => {}
  gl.useProgram(program)
  const vertex = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, vertex)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const p = gl.getAttribLocation(program, 'p')
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0)
  gl.enableVertexAttribArray(p)
  const t = gl.getUniformLocation(program, 't'),
    eye = gl.getUniformLocation(program, 'eye')
  let x = 0,
    y = 0,
    dx = 0,
    dy = 0,
    loop,
    last = 0,
    elapsed = 0
  function resize() {
    const portrait = matchMedia('(max-aspect-ratio:3/4)').matches
    const width = portrait ? 520 : innerWidth < 800 ? 800 : 1280
    canvas.width = width
    canvas.height = portrait ? (width * 13) / 6 : (width * 9) / 16
    gl.viewport(0, 0, canvas.width, canvas.height)
  }
  resize()
  window.addEventListener('resize', resize)
  window.addEventListener(
    'pointermove',
    (e) => {
      if (!loop || e.pointerType !== 'mouse') return
      dx = e.clientX / innerWidth - 0.5
      dy = e.clientY / innerHeight - 0.5
    },
    { passive: true },
  )
  function frame(now) {
    loop = requestAnimationFrame(frame)
    if (now - last < 32) return
    elapsed += Math.min(now - last, 65) * 0.001
    last = now
    x += (dx - x) * 0.06
    y += (dy - y) * 0.06
    gl.uniform1f(t, elapsed)
    gl.uniform2f(eye, x, y)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  return (on) => {
    if (on && !loop) loop = requestAnimationFrame(frame)
    if (!on && loop) {
      cancelAnimationFrame(loop)
      loop = 0
    }
  }
}
