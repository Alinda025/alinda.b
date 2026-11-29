// Interactive BIM viewer for the project pages (Three.js 0.183.2 via the import map in each page).
// Usage: <div class="viewer" data-model="../model-2.glb" data-poster="../model-2-poster.webp" data-fallback="../model.b64.txt">
const COL={
  heat_flow:['#c4262e','Heating flow'],heat_return:['#0c7dbb','Heating return'],
  vent_supply:['#3ba55c','Ventilation supply'],vent_exhaust:['#a8a7a2','Ventilation extract / exhaust'],vent_intake:['#5fb3a8','Outdoor air intake'],
  cold_water:['#1f2d7b','Cold water'],hot_water:['#e9711c','Hot water'],drainage:['#6b6b6b','Drainage'],rainwater:['#8e6cc0','Rainwater'],
  fire:['#f2b705','Dry fire riser'],sleeves:['#c9b37e','Sleeves'],sanitary:['#e2ddd2','Sanitary fixtures'],
  arch:['#cfd5dc','Architecture (context)'],equipment:['#c3c7cd','Equipment & fittings'],other:['#c3c7cd','Equipment & fittings']
};
const GREY='#c3c7cd';

document.querySelectorAll('.viewer').forEach(root=>{
  const q=s=>root.querySelector(s);
  const stage=q('.v-stage'), load=q('.v-load'), bar=q('.v-load i'), leg=q('.v-leg');
  if(root.dataset.poster) load.style.backgroundImage=`url(${root.dataset.poster})`;
  q('[data-act=full]').addEventListener('click',()=>{
    if(document.fullscreenElement) document.exitFullscreen();
    else (root.requestFullscreen||root.webkitRequestFullscreen||(()=>{})).call(root);
  });
  let started=false;
  const io=new IntersectionObserver(es=>{ if(es.some(e=>e.isIntersecting)&&!started){started=true;init().catch(err=>{load.querySelector('span').textContent='The 3D model could not be loaded.';console.error(err);});}},{rootMargin:'200px'});
  io.observe(root);

  async function init(){
    const THREE=await import('three');
    const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
    const {DRACOLoader}=await import('three/addons/loaders/DRACOLoader.js');
    const {OrbitControls}=await import('three/addons/controls/OrbitControls.js');
    const renderer=new THREE.WebGLRenderer({antialias:true});
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));
    stage.appendChild(renderer.domElement);
    const scene=new THREE.Scene(); scene.background=new THREE.Color('#0f172a');
    scene.add(new THREE.HemisphereLight(0xffffff,0x444444,1.6));
    const sun=new THREE.DirectionalLight(0xffffff,1.4); sun.position.set(1,2,1.5); scene.add(sun);
    const camera=new THREE.PerspectiveCamera(40,1,0.05,3000);
    const controls=new OrbitControls(camera,renderer.domElement);
    controls.enableDamping=true; controls.dampingFactor=0.08; const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
    controls.autoRotate=!calm; controls.autoRotateSpeed=0.5;
    controls.addEventListener('start',()=>{controls.autoRotate=false;});
    const draco=new DRACOLoader(); draco.setDecoderPath(new URL('vendor/three/addons/libs/draco/gltf/', import.meta.url).href);
    const loader=new GLTFLoader(); loader.setDRACOLoader(draco);
    const gltf=await new Promise((res,rej)=>loader.load(root.dataset.model,res,
      e=>{if(e.total)bar.style.width=Math.round(e.loaded/e.total*100)+'%';},
      async err=>{
        if(!root.dataset.fallback) return rej(err);
        try{const t=await (await fetch(root.dataset.fallback)).text();const bin=Uint8Array.from(atob(t.trim()),c=>c.charCodeAt(0));loader.parse(bin.buffer,'',res,rej);}catch(x){rej(x);}
      }));
    const meta=gltf.scene.userData.meta||[];
    const mats={}, used=new Set();
    const mat=g=>mats[g]||(mats[g]=new THREE.MeshStandardMaterial({color:(COL[g]||[GREY])[0],roughness:.7,metalness:0,side:THREE.DoubleSide,flatShading:true,
      transparent:g==='arch',opacity:g==='arch'?.35:1,depthWrite:g!=='arch'}));
    gltf.scene.traverse(o=>{
      if(!o.isMesh) return;
      let g=null, n=o;
      while(n&&!g){ if(COL[n.name]) g=n.name; else if(/^e\d+$/.test(n.name)&&meta[+n.name.slice(1)]) g=meta[+n.name.slice(1)][0]; n=n.parent; }
      g=g&&COL[g]?g:'equipment'; used.add(g==='other'?'equipment':g); o.material=mat(g);
    });
    scene.add(gltf.scene);
    // legend from the groups actually present
    leg.innerHTML='';
    [...used].forEach(g=>{const li=document.createElement('li');const i=document.createElement('i');i.style.background=COL[g][0];li.append(i,document.createTextNode(COL[g][1]));leg.append(li);});
    const box=new THREE.Box3().setFromObject(gltf.scene), size=box.getSize(new THREE.Vector3()), ctr=box.getCenter(new THREE.Vector3());
    const fit=()=>{const r=size.length()*.62;camera.position.copy(ctr).add(new THREE.Vector3(1,.75,1.15).normalize().multiplyScalar(r/Math.tan(camera.fov*Math.PI/360)));camera.near=r/200;camera.far=r*40;camera.updateProjectionMatrix();controls.target.copy(ctr);controls.update();};
    fit();
    q('[data-act=fit]').addEventListener('click',fit);
    q('[data-act=reset]').addEventListener('click',()=>{fit();controls.autoRotate=!calm;});
    const resize=()=>{const w=stage.clientWidth,h=stage.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();};
    new ResizeObserver(resize).observe(stage); resize();
    load.classList.add('fade'); setTimeout(()=>{load.hidden=true;},calm?0:420);
    let visible=true; new IntersectionObserver(es=>{visible=es[0].isIntersecting;}).observe(root);
    (function loop(){requestAnimationFrame(loop);if(!visible||document.hidden)return;controls.update();renderer.render(scene,camera);})();
  }
});
