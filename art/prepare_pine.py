"""Optimize Poly Haven's CC0 fir model for the Blender village."""

import sys
from pathlib import Path

import bpy


ROOT = Path(__file__).resolve().parents[1]
SOURCE = Path(sys.argv[sys.argv.index("--") + 1]).resolve()

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(SOURCE))
for suffix in "abc":
    pine = bpy.data.objects[f"fir_sapling_{suffix}"]
    pine.name = f"VillageFir_{suffix}"
    pine.location = (0, 0, 0)
    distant = pine.copy()
    distant.data = pine.data.copy()
    distant.name = f"VillageFir_{suffix}_distant"
    bpy.context.collection.objects.link(distant)
    for obj, ratio in ((pine, 0.22), (distant, 0.05)):
        bpy.ops.object.select_all(action="DESELECT")
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        modifier = obj.modifiers.new("Mobile geometry", "DECIMATE")
        modifier.ratio = ratio
        bpy.ops.object.modifier_apply(modifier=modifier.name)
        print("FIR_READY", obj.name, len(obj.data.polygons))

for image in bpy.data.images:
    if image.source == "FILE":
        if image.size[0] > 512 or image.size[1] > 512:
            image.scale(512, 512)
        image.pack()

bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / "art" / "pine_source.blend"))
