"""blender -b --factory-startup -t 4 --python-exit-code 1 -P art/characters/build.py [-- visitor nora ...]"""
import bpy,sys
from pathlib import Path
art=Path(__file__).resolve().parent
sys.path.insert(0,str(art))
import kit
cast=['visitor','nora','mia','elf','john','santa','walker','gingerbread','reindeer','snowman']
selection=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else cast
bpy.ops.wm.read_factory_settings(use_empty=True)
for i,kind in enumerate(selection):
    if kind in cast[-3:]:
        import mascots
        mascots.build(kind)
    else:
        import costume,face,hair
        costume.build(kind)
        face.build(kind)
        hair.build(kind)
    bpy.ops.object.select_all(action='DESELECT')
    objects=kit.realize()
    for obj in objects:obj.select_set(True)
    path=art.parents[1]/'public/cinema/cast'/(kind+'.glb')
    bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',export_animations=False,export_extras=True,
        use_selection=True,export_yup=True,export_vertex_color='ACTIVE',export_image_format='AUTO')
    print('EXPORTED',kind,len(objects),sum(len(m.data.loop_triangles) for m in objects),path.stat().st_size)
    group=bpy.data.objects.new(kind,None)
    bpy.context.scene.collection.objects.link(group)
    for obj in objects:obj.parent=group
    group.location=((i%5)*1.45,2.2*(i//5),0)
if selection==cast:
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(art/'winter-cast.blend'),compress=True)
