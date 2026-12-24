"""Optimize Poly Haven's CC0 pine model for the Blender village."""

import sys
from pathlib import Path

import bpy


ROOT = Path(__file__).resolve().parents[1]
SOURCE = Path(sys.argv[sys.argv.index("--") + 1]).resolve()

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(SOURCE))
for obj in list(bpy.context.scene.objects):
    if obj.name != "pine_sapling_small_a":
        bpy.data.objects.remove(obj, do_unlink=True)

pine = bpy.data.objects["pine_sapling_small_a"]
pine.name = "VillagePine"
pine.location = (0, 0, 0)
bpy.context.view_layer.objects.active = pine
pine.select_set(True)
modifier = pine.modifiers.new("Mobile geometry", "DECIMATE")
modifier.ratio = 0.25
bpy.ops.object.modifier_apply(modifier=modifier.name)

for image in bpy.data.images:
    if image.source == "FILE":
        if image.size[0] > 512 or image.size[1] > 512:
            image.scale(512, 512)
        image.pack()

bpy.ops.wm.save_as_mainfile(filepath=str(ROOT / "art" / "pine_source.blend"))
print("PINE_READY", len(pine.data.polygons))
