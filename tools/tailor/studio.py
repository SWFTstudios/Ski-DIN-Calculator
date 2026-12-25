"""Runs the whole sewing room inside an open Blender, a step at a time so the window stays usable. Progress goes to log.txt."""
import bpy, sys, os, traceback, importlib, builtins
F=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,F)
import atelier as A; importlib.reload(A)
LOG=open(F+'/log.txt','a',buffering=1); A.print=lambda *a,**k:LOG.write(' '.join(map(str,a))+'\n')
JOBS=[('hoodie',['hoodie','anorak']),('shell',['shell']),('puffer',['puffer']),('baggy',['baggy']),('wide',['wide'])]
def go(jobs=JOBS,size=2048):
    A.setup(); todo=list(jobs); made={}
    def step():
        if not todo: bpy.ops.wm.save_as_mainfile(filepath=F+'/ski-clothes.blend'); LOG.write('ALL DONE\n'); return None
        name,det=todo.pop(0)
        try:
            made[name]=A.sew(F,name,det,size); [setattr(o,'hide_render',True) for o in bpy.data.objects if o.type=='MESH']; made[name][0].hide_render=False
            A.dress(made[name][0],det[0],(.35,.33,.27)); z=.1 if 'baggy' not in name and name!='wide' else -.38; A.photo(F+'/'+name+'.jpg',0,1000,1100,cam=((-1.3,-3.6,z+.35),(0,0,z)),samples=48); made[name][0].hide_viewport=True
        except Exception: LOG.write(traceback.format_exc())
        return .2
    bpy.app.timers.register(step,first_interval=.3)
