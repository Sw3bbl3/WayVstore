// Build with esbuild (ESM, svg=text) and the three.core.js entry of Three.js.
// The source SVG contains two polygons, both drawn in absolute M / L commands.
import { ExtrudeGeometry, Shape, Vector2, Matrix4, Euler, Matrix3 } from 'three';
import svg from './assets/images/wayv-mark.svg';

function cutGlass(){
  const parts = svg.match(/ d="([^"]+)"/)[1].match(/M[^Z]+/g);
  const edges=[];
  const shapes=parts.map(path=>{
    const points=Array.from(path.matchAll(/([.\d]+) ([.\d]+)/g),m=>new Vector2(+m[1]-457.155,253.835-m[2]));
    points.forEach((a,i)=>{
      const b=points[(i+1)%points.length];
      edges.push(a.x,a.y,b.x-a.x,b.y-a.y);
    });
    return new Shape(points);
  });
  // The centre waist is only 9.34 SVG units high. Keep the bevel small enough
  // for the two inward mitres to clear each other, with a 118-unit total depth.
  const geometry=new ExtrudeGeometry(shapes,{
    depth:114, bevelSegments:10, bevelSize:1.5, bevelThickness:2, bevelOffset:-1.5
  });
  geometry.translate(0,0,-57);
  return {geometry,edges:new Float32Array(edges)};
}

const vert=`#version 300 es
in vec3 p,n;
uniform mat3 rotation;
uniform vec2 scale;
uniform float phase;
out vec3 P,N;
void main(){
  P=p;N=n;
  vec3 pos=rotation*p;
  pos.y+=10.*sin(phase*1.35);
  gl_Position=vec4(pos.xy*scale, -pos.z/800.,1.-pos.z/2050.);
}`;

const frag=`#version 300 es
precision highp float;
in vec3 P,N;
uniform mat3 rotation;
uniform vec4 edges[COUNT];
uniform float phase;
out vec4 color;
float strip(float x,float w){
  x/=w;
  return 1./(1.+x*x);
}
// An analytic lighting rig. The narrow bands are overhead and lateral strip lights.
vec3 studio(vec3 r){
  vec3 c=vec3(.01,.045,.14);
  float top=r.y+.38*r.x;
  float diagonal=r.x-.57*r.y;
  c+=vec3(.10,.38,.95)*smoothstep(-.1,.92,r.y);
  c+=vec3(.58,1.,1.25)*strip(top-.62,.115);
  c+=vec3(.62,.94,1.)*strip(top-.43,.022);
  c+=vec3(.32,.61,1.15)*strip(diagonal+.77,.17);
  c+=vec3(.95,1.,1.)*strip(diagonal+.55,.042);
  c+=vec3(.14,.16,.94)*strip(diagonal-.42,.2);
  c+=vec3(.6,.4,1.)*strip(r.y+.78,.055);
  c+=vec3(.3,1.,1.35)*strip(r.x-.9,.046);
  c+=vec3(.58,.84,1.)*strip(r.z+.5,.09);
  return c;
}

void main(){
  vec3 normal=normalize(N);
  vec3 V=normalize(vec3(0.,0.,2050.)-rotation*P);
  vec3 R=rotation*normal;
  vec3 ray=transpose(rotation)*refract(-V,R,1./1.53);
  float depth=clamp((P.z+59.)/max(.12,-ray.z),0.,320.);
  vec2 delta=ray.xy*depth;
  vec2 back=P.xy+delta;
  // Project the rear bevel through the glass and locate the first internal bounce.
  float hit=1.,frontD=1.e6,rearD=1.e6;
  vec2 wall=vec2(0.);
  for(int i=0;i<COUNT;++i){
    vec2 a=edges[i].xy,b=edges[i].zw;
    vec2 d=P.xy-a,e=back-a;
    float bb=dot(b,b);
    vec2 x=d-b*clamp(dot(d,b)/bb,0.,1.);
    vec2 y=e-b*clamp(dot(e,b)/bb,0.,1.);
    frontD=min(frontD,dot(x,x));
    rearD=min(rearD,dot(y,y));
    vec2 perp=vec2(-b.y,b.x);
    float den=dot(delta,perp);
    if(abs(den)>.001){
      float t=-dot(d,perp)/den;
      float u=dot(d+t*delta,b);
      if(t>.001 && t<hit && u>0. && u<bb){
        hit=t;
        wall=perp*inversesqrt(bb);
      }
    }
  }
  float df=sqrt(frontD),dr=sqrt(rearD);
  vec2 farPoint=P.xy+hit*delta+(1.-hit)*reflect(delta,wall);
  vec2 uv=farPoint/430.;
  vec3 ref=reflect(-V,R);
  vec3 soft=studio(ref);
  float incidence=clamp(dot(V,R),0.,1.);
  float edge=clamp(1.-abs(normal.z),0.,1.);
  float fresnel=.06+.94*pow(1.-incidence,4.);
  // The distant midnight cyclorama and a bank of blue lights behind the mark.
  float t=uv.y-.27*uv.x+ref.x*.17+.06*sin(phase);
  float shoulder=uv.x+.56*uv.y+ref.y*.7;
  vec3 c=vec3(.005,.04,.16);
  c+=vec3(.006,.095,.48)*strip(t+.22,.28);
  c+=vec3(.04,.32,.68)*strip(t-.48,.18);
  c+=vec3(.05,.34,.75)*strip(shoulder+.69,.25);
  c+=vec3(.11,.46,.94)*strip(shoulder-.66,.19);
  c+=vec3(.25,.12,.54)*strip(t+.58,.09);
  c*=vec3(.77,.81,.94)*(.7+.3*smoothstep(-.1,.52,t));
  // Reflections folded back from the side walls.
  if(hit<1.){
    vec3 bounce=rotation*vec3(reflect(ray.xy,wall),ray.z);
    c*=.46+.42*hit;
    c+=studio(bounce)*vec3(.10,.45,.88)*(.22+.78*strip(hit-.68,.19));
    c+=vec3(.22,.77,1.)*strip(hit-.14,.064);
    c+=vec3(.08,.33,.88)*strip(hit-.88,.05);
  }
  float pathLight=.56+.44*sin(P.x*.019+P.y*.027+ref.y*5.);
  c+=vec3(.015,.25,.64)*exp(-df*.065);
  c+=vec3(.35,.87,1.)*strip(dr,2.6)*(.32+.68*pathLight);
  c+=vec3(.43,.23,.87)*strip(dr-5.5,1.45)*(.16+.45*pathLight);
  c+=vec3(.26,.6,1.)*strip(df-9.,1.75)*(.35+.65*pathLight);
  // Narrow reflected white light, separated into spectral bands at the cut.
  c=mix(c,soft,clamp(.06+.9*fresnel+.64*sqrt(edge),.0,.95));
  c+=vec3(.12,.61,.93)*strip(df,1.35);
  c+=vec3(.52,.89,1.)*pow(1.-incidence,3.);
  float band=ref.x+.51*ref.y-.15*sin(phase*.7);
  c+=vec3(.35,.69,.97)*strip(band+.22,.092)*(.22+.68*edge);
  c+=vec3(.78,.92,1.)*strip(band+.24,.014)*(.09+.91*edge);
  color=vec4(c,1.);
}`;

export function initCrystal(container){
  if(!container || container.querySelector('canvas')) return;
  const canvas=document.createElement('canvas');
  canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;';
  canvas.setAttribute('aria-hidden','true');
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
  if(!gl) return;
  const {geometry,edges}=cutGlass();
  const program=gl.createProgram();
  function attach(type,source){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){
      console.warn(gl.getShaderInfoLog(shader));
      return false;
    }
    gl.attachShader(program,shader);
    gl.deleteShader(shader);
    return true;
  }
  if(!attach(gl.VERTEX_SHADER,vert)||!attach(gl.FRAGMENT_SHADER,frag.replaceAll('COUNT',String(edges.length/4)))) return;
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) return;
  gl.useProgram(program);
  for (const [name,data] of [['p',geometry.attributes.position],['n',geometry.attributes.normal]]){
    const loc=gl.getAttribLocation(program,name);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,data.array,gl.STATIC_DRAW);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc,3,gl.FLOAT,false,0,0);
  }
  const uniform=name=>gl.getUniformLocation(program,name);
  const rot=uniform('rotation'),scale=uniform('scale'),phase=uniform('phase');
  gl.uniform4fv(uniform('edges[0]'),edges);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.CULL_FACE);
  const matrix=new Matrix3(),m4=new Matrix4(),euler=new Euler();
  let visible=true,frame=0,last=0,time=0,x=0,y=0,tx=0,ty=0,dirty=true;
  const reduced=()=>document.documentElement.classList.contains('reduced');
  function queue(){
    if(!frame && visible && !document.hidden) frame=requestAnimationFrame(draw);
  }
  function draw(now){
    frame=0;
    if(!visible || !container.isConnected || gl.isContextLost()) return;
    const fixed=reduced();
    const dt=Math.min(80,now-last)/1000;
    last=now;
    if(!fixed){
      time+=dt*.53;
      const k=1-Math.exp(-dt*5);
      x+=(tx-x)*k;
      y+=(ty-y)*k;
    }
    const t=fixed?0:time;
    if(dirty){
      dirty=false;
      const w=container.clientWidth,h=container.clientHeight;
      if(!w||!h){dirty=true;return;}
      const dpr=Math.min(2,devicePixelRatio||1,1500/Math.max(w,h));
      canvas.width=Math.round(w*dpr); canvas.height=Math.round(h*dpr);
      gl.viewport(0,0,canvas.width,canvas.height);
      const size=Math.min(w/1040,h/675);
      gl.uniform2f(scale,2*size/w,2*size/h);
    }
    euler.set(.16+.105*Math.sin(t)+(fixed?0:y*.28),-.27+.19*Math.sin(t*.71)+(fixed?0:x*.45),-.066+.038*Math.sin(t*.87),'YXZ');
    matrix.setFromMatrix4(m4.makeRotationFromEuler(euler));
    gl.uniformMatrix3fv(rot,false,matrix.elements);
    gl.uniform1f(phase,t);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES,0,geometry.attributes.position.count);
    if(!container.classList.contains('crystal-ready')){
      if(gl.getError()!==gl.NO_ERROR) return;
      container.classList.add('crystal-ready');
    }
    if(!fixed) queue();
  }
  container.appendChild(canvas);
  const resize=new ResizeObserver(()=>{dirty=true;queue()});
  resize.observe(container);
  const motion=new MutationObserver(queue);
  motion.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  const io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;queue()});
  io.observe(container);
  function point(event){
    if(event.pointerType==='touch'||reduced()) return;
    const r=container.getBoundingClientRect();
    tx=2*(event.clientX-r.left)/r.width-1;
    ty=2*(event.clientY-r.top)/r.height-1;
  }
  function reset(){tx=ty=0}
  container.addEventListener('pointermove',point);
  container.addEventListener('pointerleave',reset);
  document.addEventListener('visibilitychange',queue);
  function cleanup(){
    cancelAnimationFrame(frame);
    resize.disconnect();motion.disconnect();io.disconnect();
    document.removeEventListener('visibilitychange',queue);
    container.removeEventListener('pointermove',point);
    container.removeEventListener('pointerleave',reset);
    container.classList.remove('crystal-ready');
    canvas.remove();
  }
  canvas.addEventListener('webglcontextlost',cleanup,{once:true});
  queue();
  return cleanup;
}
