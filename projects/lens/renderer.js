const vertexSource = `
attribute vec2 position;
void main() { gl_Position = vec4(position, 0.0, 1.0); }
`;

const fragmentSource = `
precision mediump float;
uniform vec2 resolution;
uniform vec2 lightPosition;
uniform float time, stage, scale, tilt, refraction, material, sequence;
uniform float yaw, roll, lift, energy;

mat2 rotate(float angle) {
  float c = cos(angle), s = sin(angle);
  return mat2(c,-s,s,c);
}
float stripe(float value, float width) {
  return 1.0 - smoothstep(width, width + .026, abs(fract(value-.5)-.5));
}
vec3 field(vec2 point, vec3 tint) {
  vec2 grid = rotate(.36) * point;
  float bands = stripe(grid.x * 10.0, .026) * .46
              + stripe(grid.y * 10.0, .020) * .34;
  float horizon = exp(-abs(point.y + .13 + .19 * point.x)*7.0);
  float haze = exp(-dot(point-vec2(.18,.02),point-vec2(.18,.02))*2.8);
  float beam = exp(-abs(grid.y - .22*lightPosition.y - .14*sin(time*.9))*38.0);
  float returnBeam = exp(-abs(grid.y - .18 + .09*sin(time*1.35))*82.0);
  return vec3(.047,.043,.087) + tint * (bands*.20 + haze*.22 + horizon*.14 + beam*.28 + energy*returnBeam*.28);
}
void main() {
  vec2 uv = (gl_FragCoord.xy - resolution*.5) / min(resolution.x,resolution.y);
  vec3 cold = vec3(.49,.39,.89);
  vec3 warm = vec3(.81,.37,.18);
  vec3 prism = vec3(.55,.27,.81);
  vec3 tone = mix(cold,warm,smoothstep(.0,1.0,material));
  tone = mix(tone,prism,smoothstep(1.0,2.0,material));

  vec2 center = vec2(stage * .31, stage * .06 + lift);
  vec3 outside = field(uv, tone);
  vec2 local = rotate(tilt+roll) * (uv-center);
  float width = scale * (.20 + .80*abs(cos(yaw)));
  vec2 circle = local / vec2(width,scale);
  float roundness = pow(pow(abs(circle.x),2.0)+pow(abs(circle.y),2.0),.5);
  float bevel = max(abs(circle.x)*.78 + abs(circle.y)*.51, abs(circle.y)*.94);
  float edge = mix(roundness,bevel,smoothstep(1.0,2.0,material)*.86);
  float thickness = sqrt(max(.0,1.0-min(.999,edge*edge)));
  float softEdge = 2.1 / min(resolution.x,resolution.y);
  float body = 1.0-smoothstep(1.0-softEdge,1.0+softEdge,edge);
  vec2 deflect = (uv-center) * (.20 + refraction*.72 + sequence*.16) / (.29+thickness);
  float split = .034 + refraction*.081 + max(0.0,material-1.0)*.060;
  vec3 through = vec3(field(uv-deflect*(1.0+split),tone).r,
                      field(uv-deflect,tone).g,
                      field(uv-deflect*(1.0-split),tone).b);
  vec3 normal = normalize(vec3(circle*.83,max(.08,thickness)));
  vec3 light = normalize(vec3(lightPosition*.86 + vec2(-.45 + .28*sin(yaw),.58),.85));
  float specular = pow(max(dot(normal,light),.0),32.0);
  float broad = pow(max(dot(normal,light),.0),6.0);
  float ring = exp(-abs(edge-.966)*58.0);
  float secondRing = exp(-abs(edge-.842)*63.0);
  float fresnel = pow(1.0-max(normal.z,.0),2.35);
  float reflection = exp(-abs((rotate(-.48)*circle).x + lightPosition.x*.35 + .26)*19.0);
  float highlight = reflection * smoothstep(-.85,.45,circle.y);
  vec3 colors = .63 + .37 * cos(vec3(.0,2.09,4.18) + 5.0*atan(circle.y,circle.x+.001) + refraction*3.5);
  vec3 glass = through * (1.06-.24*material)
    + tone*(.12+.68*fresnel + .16*broad + .15*secondRing)
    + vec3(.81,.79,1.0)*(.17*highlight + .48*specular)
    + mix(vec3(.79,.72,1.0),colors,.36+refraction*.53) * ring * (.53+.29*broad);

  float aura = exp(-abs(edge-1.02)*10.0)*.14;
  float contact = exp(-pow(abs(uv.y-center.y+scale*.88)*13.0,2.0)-pow(abs(uv.x-center.x)*2.7,2.0));
  vec2 polar = uv-center;
  float orbit = abs(length(polar*vec2(1.0,1.9))-scale*(1.37+.10*sin(roll)));
  float phase = atan(polar.y,polar.x);
  float stream = pow(max(.0,cos(phase-time*2.4)),8.0);
  vec3 trail = mix(tone,vec3(.76,.78,1.0),stream) * exp(-orbit*170.0) * (.19 + .72*stream) * energy;
  vec3 result = mix(outside*.95 + tone*(aura+contact*.22)+trail,glass+trail*.36,body);
  result *= 1.0 - min(.37,dot(uv,uv)*.13);
  float noise=fract(sin(dot(mod(gl_FragCoord.xy,251.0),vec2(12.9898,78.233)))*437.5854);
  result += (noise-.5)*.024;
  gl_FragColor = vec4(clamp(result,0.0,1.0),1.0);
}
`;

function compile(gl, kind, source) {
  const shader = gl.createShader(kind);
  gl.shaderSource(shader,source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader));
  }
  return shader;
}

function webgl(canvas) {
  const gl = canvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:true});
  if (!gl) return null;
  const program = gl.createProgram();
  gl.attachShader(program,compile(gl,gl.VERTEX_SHADER,vertexSource));
  gl.attachShader(program,compile(gl,gl.FRAGMENT_SHADER,fragmentSource));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program,'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
  const uniforms = Object.fromEntries(
    ['resolution','lightPosition','time','stage','scale','tilt','refraction','material','sequence','yaw','roll','lift','energy']
      .map(name => [name,gl.getUniformLocation(program,name)])
  );
  canvas.dataset.renderer = 'webgl';
  return (state) => {
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.uniform2f(uniforms.resolution,canvas.width,canvas.height);
    gl.uniform2f(uniforms.lightPosition,state.x,state.y);
    for (const name of ['time','stage','scale','tilt','refraction','material','sequence','yaw','roll','lift','energy']) {
      gl.uniform1f(uniforms[name],state[name]);
    }
    gl.drawArrays(gl.TRIANGLES,0,3);
  };
}

function drawing(canvas) {
  const ctx = canvas.getContext('2d');
  const tones = ['#b5a1ff','#cf9169','#ec99e5'];
  canvas.dataset.renderer = 'canvas';
  return state => {
    const {width,height} = canvas;
    const r = Math.min(width,height) * state.scale;
    const x = width*.5+state.stage*Math.min(width,height)*.31;
    const y = height*.5-(state.stage*.06+state.lift)*Math.min(width,height);
    const widthFactor = .20 + .8*Math.abs(Math.cos(state.yaw));
    const angle = -state.tilt-state.roll;
    const tint = tones[Math.round(state.material)];
    const background = ctx.createRadialGradient(x,y,0,x,y,Math.max(width,height)*.66);
    background.addColorStop(0,'#342f52');
    background.addColorStop(1,'#10101b');
    ctx.fillStyle = background;
    ctx.fillRect(0,0,width,height);
    function grid(warp) {
      const step = r*.28;
      ctx.strokeStyle = tint+'66';
      ctx.lineWidth = 1;
      for (const transpose of [false,true]) {
        for (let line=-17;line<=17;line++) {
          ctx.beginPath();
          for (let i=-16;i<=16;i++) {
            const a = line*step;
            const b = i*step;
            const distance = Math.hypot(a,b);
            const bend = 1 + warp * Math.exp(-distance/r);
            ctx.lineTo((transpose ? b : a)*bend,(transpose ? a : b)*bend);
          }
          ctx.stroke();
        }
      }
    }
    function edge(factor=1) {
      const radius = r*factor;
      ctx.beginPath();
      if (state.material>1.5) {
        for (let i=0;i<6;i++) {
          const angle = (i+.5)*Math.PI/3;
          ctx.lineTo(Math.cos(angle)*radius,Math.sin(angle)*radius);
        }
        ctx.closePath();
      } else ctx.arc(0,0,radius,0,Math.PI*2);
    }
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(-.28+state.roll*.12);
    grid(0);
    ctx.restore();
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(angle);
    ctx.scale(widthFactor,1);
    edge();
    ctx.fillStyle = '#131326';
    ctx.fill();
    ctx.save();
    ctx.clip();
    grid(.8+state.refraction);
    const spot = ctx.createRadialGradient(r*(state.x*.65+.32*Math.sin(state.yaw)),r*(-state.y*.65-.25),0,0,0,r*1.25);
    spot.addColorStop(0,'#ffffff99');
    spot.addColorStop(.3,tint+'77');
    spot.addColorStop(.72,'#2b285747');
    spot.addColorStop(1,tint+'bf');
    ctx.fillStyle = spot;
    ctx.fillRect(-r,-r,2*r,2*r);
    ctx.restore();
    const rim = ctx.createLinearGradient(-r,-r,r,r);
    rim.addColorStop(0,'#90d9ff');
    rim.addColorStop(.23,tint);
    rim.addColorStop(.51,'#fff4ff');
    rim.addColorStop(.72,state.material>1.5 ? '#ffb47b' : tint);
    rim.addColorStop(1,'#b664ff');
    edge(.995);
    ctx.strokeStyle = rim;
    ctx.shadowColor = tint;
    ctx.shadowBlur = r*.038;
    ctx.lineWidth = Math.max(1.5,r*.017);
    ctx.stroke();
    ctx.shadowBlur = 0;
    edge(.963);
    ctx.strokeStyle = tint+'72';
    ctx.lineWidth = Math.max(1,r*.0055);
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(state.roll*.38);
    const ray = ctx.createLinearGradient(-r*1.6,0,r*1.6,0);
    ray.addColorStop(0,'#b9aeff00');
    ray.addColorStop(.37,tint+'70');
    ray.addColorStop(.55,'#fff0ffc0');
    ray.addColorStop(1,'#b9aeff00');
    ctx.strokeStyle = ray;
    ctx.globalAlpha = state.energy;
    ctx.lineWidth = Math.max(1,r*.009);
    ctx.beginPath();
    ctx.ellipse(0,0,r*1.49,r*.43,0,state.time*.82,state.time*.82+Math.PI*1.44);
    ctx.stroke();
    ctx.globalCompositeOperation = 'screen';
    for (let point=0;point<11;point++) {
      const orbit = state.time*(.38+point*.025)+point*2.399;
      const distance = r*(1.17+(point%4)*.13);
      ctx.fillStyle = point%3===0 ? '#e9dcff' : tint;
      ctx.globalAlpha = (.30+.35*Math.sin(orbit)**2)*state.energy;
      ctx.beginPath();
      ctx.arc(Math.cos(orbit)*distance,Math.sin(orbit)*distance*.57,1.3+point%3*.44,0,Math.PI*2);
      ctx.fill();
    }
    ctx.restore();
  };
}

export function createRenderer(canvas) {
  try {
    const shader = webgl(canvas);
    if (shader) return {canvas,draw:shader};
  } catch {
    const replacement = canvas.cloneNode(false);
    canvas.replaceWith(replacement);
    canvas = replacement;
  }
  return {canvas,draw:drawing(canvas)};
}
