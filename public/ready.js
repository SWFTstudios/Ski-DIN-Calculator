/* Getting looks ready before they are needed. The first time something of a new kind is drawn, the graphics card has to prepare a program for it, and
   the whole game stands still while it does: a few times a tenth of a second on a computer, a lot longer on a phone. That is what used to stop the ride
   at the start and again just before the base. So nothing is drawn until its program is there. The card prepares them on the side, and whatever is
   not ready yet is left out of the picture for those few moments. It is far away then, or still hidden, so nobody sees it come in.
   Its pictures go over to the card first as well, one at a time. Nothing is ever done all at once, not even while you stand still: a few milliseconds a
   picture, or the first second on the mountain is one long stop. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
const NEW=2, SLICE=9, LATE=4000; // how many new kinds are begun in one picture while you ride, how many ms a picture may spend on them while you stand still, and after how many ms something is drawn anyway
const kindOf=o=>`${o.isInstancedMesh?o.instanceColor?2:1:0}${o.isSkinnedMesh?1:0}${o.morphTargetInfluences?1:0}${o.geometry.attributes.color?.itemSize||0}${o.geometry.attributes.tangent?1:0}`;
export function makeReady(gl){
  const known=new WeakMap(), jobs=new Map(), hidden=new Map(), sent=new WeakSet(), wanted=new WeakSet(), deep=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking}), shades=new Set();
  let lost=false, waits=0, warmed=0, most=0, until=0, fresh=0;gl.domElement.addEventListener('webglcontextlost',()=>{lost=true;});
  const programOf=m=>gl.properties.get(m).currentProgram, done=p=>!p||p.isReady(), spare=calm=>calm&&performance.now()<until;
  // Asking a program for its inputs is what makes the page wait for it, on browsers that can't prepare them on the side. So that is done here, one after the other.
  const warm=(j,calm)=>{while(j.programs.length){if(warmed&&!spare(calm))return false;warmed++;fresh++;j.programs.pop()?.getUniforms?.();}return true;};
  // Three.js draws something see-through with two sides in two goes and gives it a new version every time, which says nothing about its program.
  const versionOf=m=>m.transparent&&m.side===THREE.DoubleSide&&!m.forceSinglePass?-1:m.version;
  const kinds=(m,to)=>{const v=versionOf(m);let k=known.get(m);if(!k||k.v!==v)known.set(m,k={v,on:new Set()});return k.on.has(to)?k.on:(k.add=()=>k.on.add(to),null);};
  function begin(o,m,scene,cam){
    const job={from:performance.now(),programs:[],pictures:[]}, all=o.material;
    // One object at a time and without what hangs from it.
    const kids=o.children;o.children=[];o.material=m;
    try{gl.compile(o,cam,scene);job.programs.push(programOf(m));
      const shade=o.castShadow&&gl.shadowMap.enabled&&!o.customDepthMaterial&&kindOf(o).slice(0,3);
      if(shade&&!shades.has(shade)){shades.add(shade);const fog=scene.fog, d=deep.clone();o.material=d;scene.fog=null;try{gl.compile(o,cam,scene);job.programs.push(programOf(d));}finally{scene.fog=fog;}}
    }catch(e){console.warn(e);}finally{o.children=kids;o.material=all;}
    for(const t of [...Object.values(m),...Object.values(gl.properties.get(m).uniforms||{}).map(u=>u?.value)])if(t?.isTexture&&!t.isRenderTargetTexture&&!t.isDepthTexture&&t.version>0&&t.image&&!sent.has(t)){sent.add(t);job.pictures.push(t);}
    return job;
  }
  const finished=(j,calm)=>{if(j.pictures.length){while(j.pictures.length){if(waits&&!spare(calm))return false;waits++;gl.initTexture(j.pictures.pop());}}
    return j.programs.every(done)?warm(j,calm):performance.now()-j.from>LATE;};
  return {
    /* Call it right before the scene is drawn, with the target already set. `calm` is while you stand still: then the picture simply waits until all
       that is in it is ready. Says whether to draw now. */
    look(scene,cam,calm=false,slice=SLICE){
      if(lost)return true;waits=warmed=0;until=performance.now()+slice;let begun=0, wait=false;
      for(const [m,js] of jobs)for(const [k,j] of js)if(finished(j,calm)){js.delete(k);kinds(m,k)||known.get(m).add();if(!js.size)jobs.delete(m);}
      const to=gl.getRenderTarget()?'t':'c';
      const visit=(o,seen,next=false)=>{
        seen=seen&&o.visible;next=next||seen||wanted.has(o);
        if(o.material&&o.geometry&&(o.isMesh||o.isPoints||o.isLine)){
          let ok=true;const k=to+kindOf(o);
          for(const m of Array.isArray(o.material)?o.material:[o.material]){
            if(kinds(m,k))continue;
            let js=jobs.get(m);if(!js?.has(k)){
              if((!begun||(calm?spare(true):begun<NEW))&&(next||calm||!begun)){begun++;const j=begin(o,m,scene,cam);if(!js)jobs.set(m,js=new Map());js.set(k,j);if(finished(j,calm)){js.delete(k);if(!js.size)jobs.delete(m);kinds(m,k)||known.get(m).add();continue;}}
            }
            ok=false;
          }
          const was=hidden.get(o);
          if(ok){if(was!==undefined){o.layers.mask=was;hidden.delete(o);}}
          else{if(seen)wait=true;if(was===undefined){hidden.set(o,o.layers.mask);o.layers.mask=0;}}
        }
        for(const c of o.children)visit(c,seen,next);
      };
      visit(scene,true);if(hidden.size)for(const o of hidden.keys())if(!o.parent){o.layers.mask=hidden.get(o);hidden.delete(o);}most=Math.max(most,hidden.size);return !(calm&&wait);
    },
    // Have this many more got ready since the last time this said yes?
    more(n){return fresh>=n&&!(fresh=0);},
    // Draw everything at once from here on, ready or not: photos and films can't wait.
    flush(){for(const [o,m] of hidden)o.layers.mask=m;hidden.clear();jobs.clear();},
    /* Easing the picture down or up a step can change every program at once. This gets the other ones ready while you ride on with the ones you have.
       `as(on)` switches the settings to the new ones and back, `target` is what the new ones are drawn to. Call the answer once a picture: true is done. */
    ahead(scene,cam,as,target){
      const list=[], had=new Set(), programs=[];scene.traverse(o=>{if(o.material&&o.geometry)for(const m of [].concat(o.material)){const k=kindOf(o), id=m.uuid+k;if(!had.has(id)){had.add(id);list.push([o,m,k]);}}});
      const compile=(o,m)=>{const kids=o.children, all=o.material;o.children=[];o.material=m;try{gl.compile(o,cam,scene);}catch{}finally{o.children=kids;o.material=all;}}, from=performance.now();
      return ()=>{
        const was=gl.getRenderTarget(), some=list.splice(0,4);
        if(some.length){as(true);gl.setRenderTarget(target());for(const [o,m] of some){compile(o,m);programs.push(programOf(m));}
          as(false);gl.setRenderTarget(was);for(const [o,m] of some)compile(o,m);return false;} // and back to the one in use
        return programs.every(done)||performance.now()-from>LATE*2;
      };
    },
    // After such a change: what `ahead` got ready needs no second look.
    sure(scene,to){scene.traverse(o=>{if(o.material&&o.geometry)for(const m of [].concat(o.material)){const k=to+kindOf(o);kinds(m,k)||known.get(m).add();}});},
    // Is any part of this one still left out of the picture? Asking also puts it in line with what you can see, though it is hidden itself.
    missing(root){wanted.add(root);if(!hidden.size)return false;let some=false;root.traverse(o=>{some||=hidden.has(o);});return some;},
    get busy(){return jobs.size;}, get near(){return most?1-hidden.size/most:0;}, // how much of the first picture is there, 0 to 1
    get hidden(){return hidden.size;}
  };
}
