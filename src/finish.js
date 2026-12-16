import * as T from 'three'

// Small studio-like windows in the brass, independent of the viewer's orbit.
export function reflections(scene){
  const canvas=document.createElement('canvas')
  canvas.width=512
  canvas.height=256
  const g=canvas.getContext('2d')
  const gradient=g.createLinearGradient(0,0,0,256)
  for(const [k,color] of [[0,'#9ebdff'],[.38,'#182445'],[.56,'#31180d'],[1,'#b3cbfc']])gradient.addColorStop(k,color)
  g.fillStyle=gradient
  g.fillRect(0,0,512,256)
  for(const [x,y,w,h] of [[50,88,84,45],[165,60,14,76],[250,96,44,31],[410,40,23,89]]){
    g.fillStyle='#fff4d9'
    g.fillRect(x,y,w,h)
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.mapping=T.EquirectangularReflectionMapping
  scene.environment=map
  scene.environmentIntensity=.38
}

// A single depth-aware lens pass. A small aperture blur isolates the train
// without softening the UI. Use a normalised target on non-HDR devices.
export function lens(renderer,camera){
  const hdr=renderer.extensions.has('EXT_color_buffer_float')
  const target=new T.WebGLRenderTarget(1,1,{
    type:hdr?T.HalfFloatType:T.UnsignedByteType,
    depthTexture:new T.DepthTexture(1,1),
    samples:Math.min(matchMedia('(pointer:coarse)').matches?0:2,renderer.capabilities.maxSamples)
  })
  const uniforms={
    image:{value:target.texture},depth:{value:target.depthTexture},focus:{value:10},
    clip:{value:new T.Vector2(camera.near,camera.far)},resolution:{value:new T.Vector2()},crop:{value:1}
  }
  const mat=new T.ShaderMaterial({
    uniforms,
    vertexShader:`varying vec2 vUv;
      void main(){vUv=uv; gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 vUv;
      uniform sampler2D image,depth;
      uniform vec2 clip,resolution;
      uniform float focus,crop;
      void main(){
        float z=texture2D(depth,vUv).r;
        float distance=clip.x*clip.y/(clip.y-z*(clip.y-clip.x));
        float circle=smoothstep(.14,.97,abs(focus/distance-1.));
        vec2 scale=crop*resolution.y/resolution;
        vec3 rgb=texture2D(image,vUv).rgb;
        vec3 bloom=vec3(0.);
        float angle=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
        vec2 dir=vec2(cos(angle*6.28),sin(angle*6.28));
        for(int i=1;i<=14;i++){
          dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
          vec2 offset=dir*scale*sqrt(float(i)/14.);
          rgb+=texture2D(image,vUv+offset*circle*.006).rgb;
          vec3 b=texture2D(image,vUv+offset*.014).rgb;
          bloom+=max(vec3(0.),b-.83);
        }
        rgb=rgb/15.+bloom*.014;
        rgb*=.91;
        rgb=rgb*(2.51*rgb+.03)/(rgb*(2.43*rgb+.59)+.14);
        gl_FragColor=vec4(rgb,1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(angle-.5)*.018;
      }`
  })
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),mat)
  quad.frustumCulled=false
  const screen=new T.OrthographicCamera(-1,1,1,-1,0,1)
  return (scene,focus)=>{
    const size=renderer.getDrawingBufferSize(uniforms.resolution.value)
    target.setSize(size.x,size.y)
    uniforms.focus.value=focus
    uniforms.crop.value=camera.zoom
    renderer.setRenderTarget(target)
    renderer.render(scene,camera)
    renderer.setRenderTarget(null)
    renderer.render(quad,screen)
  }
}

export function mountains(random){
    const g=new T.CylinderGeometry(33,34,24,320,28,true)
    const p=g.attributes.position,colors=[]
    const ridge=Array.from({length:48},()=>random()*10+5)
    for(let i=0;i<p.count;i++){
      const u=(i%321)/320*48, t=(p.getY(i)+12)/24
      const r=Math.floor(u),jag=random()-.5
      const y=t*(T.MathUtils.lerp(ridge[r%48],ridge[(r+1)%48],u-r)+jag*2.6)-1
      const bulge=1+.024*jag-.29*(1-t)+.093*Math.sin(4*u+t)
      p.setXYZ(i,p.getX(i)*bulge,y,p.getZ(i)*bulge)
      const snow=y>6+3*jag
      colors.push(...new T.Color(snow?0xcde5ff:0x344773).multiplyScalar(.65+random()*.4).toArray())
    }
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.computeVertexNormals()
    return new T.Mesh(g,new T.MeshStandardMaterial({side:T.BackSide,vertexColors:true,flatShading:true}))
}

// One radial spray of drooping twigs per branch, with broken caps of snow.
export function fir(random,near){
  const vertices=[],colors=[]
  function triangle(a,b,c,color){
    vertices.push(...a,...b,...c)
    const rgb=new T.Color(color).multiplyScalar(.74+random()*.38).toArray()
    colors.push(...rgb,...rgb,...rgb)
  }
  const layers=near?12:8
  for(let j=0;j<layers;j++){
    const t=j/layers,count=Math.floor((near?17:11)-t*7)
    for(let i=0;i<count;i++){
      const az=(i+random()*.32)*Math.PI*2/count+j*1.72
      const r=(.285-.223*t)*(.78+random()*.29)
      const y=.24+.77*t+random()*.042
      const flurry=.125*(1-t)+.033
      function at(length,side,rise){
        return [r*(length*Math.sin(az)+side*Math.cos(az)),
          y+rise*flurry-flurry*length,
          r*(length*Math.cos(az)-side*Math.sin(az))]
      }
      const green=[0x0a2a26,0x103e39,0x12483d][i%3]
      const a=at(0,0,0),b=at(.67,-.28,0),c=at(1,0,-.14),d=at(.67,.28,0)
      triangle(a,b,c,green)
      triangle(a,c,d,green)
      if(near)for(let k=0;k<13;k++){
        const u=.22+k*.054,s=k%2?1:-1
        triangle(at(u,-.069*s,.086),at(u,.13*s,0),at(u+.21,s*(.1+random()*.25),-.17-random()*.14),green)
      }
      if(random()>.19){
        const e=at(.13,0,.027),f=at(.64,-.215,.05),g=at(.85+random()*.14,0,.024)
        const h=at(.65,.21,.05),p=at(.57,0,.28)
        triangle(e,f,p,0xcbdcf7)
        triangle(f,g,p,0xe3edff)
        triangle(g,h,p,0xe3edff)
        triangle(h,e,p,0xbccfe9)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.computeVertexNormals()
  return geo
}
