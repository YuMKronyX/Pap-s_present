"""Generate the winter village in Blender and export it as a glTF model."""

import math
import os
import random
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Euler, Vector


ROOT = Path(__file__).resolve().parents[1]
ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
GLB = Path(ARGS[0]).resolve() if ARGS else ROOT / "art" / "village.glb"
MOBILE_GLB = GLB.with_name(f"{GLB.stem}-mobile{GLB.suffix}")
BLEND = ROOT / "art" / "village.blend"
PREVIEW = Path(ARGS[1]).resolve() if len(ARGS) > 1 else None
random.seed(25)

bpy.ops.object.select_all(action="SELECT")
bpy.ops.object.delete(use_global=False)

with bpy.data.libraries.load(str(ROOT / "art" / "pine_source.blend"), link=False) as (source, target):
    target.objects = [f"VillageFir_{suffix}{distance}"
                      for distance in ("", "_distant") for suffix in "abc"]
pine_templates = target.objects
pine_objects = []
mobile_replacements = []


def textured_surface(shader, color, kind, seed):
    if kind in {"photo_wood", "photo_planks", "photo_snow"}:
        nodes = shader.id_data.nodes
        links = shader.id_data.links
        prefix = {"photo_wood": "weathered_plank_siding",
                  "photo_planks": "brown_planks_03", "photo_snow": "snow_02"}[kind]
        albedo = nodes.new("ShaderNodeTexImage")
        albedo.image = bpy.data.images.load(
            str(ROOT / "art" / "textures" / f"{prefix}_diff_1k.jpg"), check_existing=True
        )
        links.new(albedo.outputs["Color"], shader.inputs["Base Color"])
        normal_texture = nodes.new("ShaderNodeTexImage")
        normal_texture.image = bpy.data.images.load(
            str(ROOT / "art" / "textures" / f"{prefix}_nor_gl_1k.jpg"), check_existing=True
        )
        normal_texture.image.colorspace_settings.name = "Non-Color"
        normal_map = nodes.new("ShaderNodeNormalMap")
        normal_map.inputs["Strength"].default_value = 0.18 if kind == "photo_snow" else 0.45
        links.new(normal_texture.outputs["Color"], normal_map.inputs["Color"])
        links.new(normal_map.outputs["Normal"], shader.inputs["Normal"])
        if kind == "photo_snow":
            roughness = nodes.new("ShaderNodeTexImage")
            roughness.image = bpy.data.images.load(
                str(ROOT / "art" / "textures" / f"{prefix}_rough_1k.jpg"), check_existing=True
            )
            roughness.image.colorspace_settings.name = "Non-Color"
            links.new(roughness.outputs["Color"], shader.inputs["Roughness"])
        return
    rng = np.random.default_rng(seed)
    size = 256
    yy, xx = np.mgrid[0:size, 0:size]
    grain = rng.normal(0, 0.035 if kind == "wood" else 0.018, (size, size))
    if kind == "wood":
        grain += 0.07 * np.sin(yy * 0.55 + 0.9 * np.sin(xx * 0.055))
        grain += 0.035 * np.sin(yy * 1.4 + np.sin(xx * 0.12))
    elif kind == "stone":
        grain += 0.045 * np.sin(xx * 0.13) * np.sin(yy * 0.16)
    rgba = np.ones((size, size, 4), dtype=np.float32)
    rgba[:, :, :3] = np.clip(np.array(color)[None, None, :] * (1 + grain[:, :, None]), 0, 1)
    image = bpy.data.images.new(f"{kind}_{seed}", width=size, height=size, alpha=True)
    image.pixels.foreach_set(rgba.ravel())
    image.pack()
    nodes = shader.id_data.nodes
    texture = nodes.new("ShaderNodeTexImage")
    texture.image = image
    shader.id_data.links.new(texture.outputs["Color"], shader.inputs["Base Color"])


def material(name, color, roughness=0.8, metallic=0.0, emission=None, texture=None, seed=0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Metallic"].default_value = metallic
    if texture:
        textured_surface(shader, color, texture, seed)
    if emission:
        shader.inputs["Emission Color"].default_value = (*emission, 1)
        shader.inputs["Emission Strength"].default_value = 2.0
    return mat


materials = {
    "snow": material("Neige", (0.79, 0.87, 0.92), 0.92, texture="photo_snow", seed=1),
    "snow_shadow": material("Neige bleutée", (0.62, 0.73, 0.80), 0.94),
    "wood": material("Bois brun", (0.20, 0.095, 0.045), texture="photo_wood", seed=2),
    "wood_dark": material("Bois sombre", (0.085, 0.042, 0.025), texture="wood", seed=3),
    "wood_light": material("Bois clair", (0.33, 0.18, 0.08), texture="photo_planks", seed=4),
    "redwood": material("Bois rouge", (0.27, 0.075, 0.047), texture="photo_wood", seed=5),
    "roof": material("Ardoise", (0.075, 0.09, 0.105), 0.9, texture="stone", seed=6),
    "stone": material("Pierre", (0.24, 0.21, 0.19), 0.96, texture="stone", seed=7),
    "stone_light": material("Pierre claire", (0.35, 0.31, 0.27), 0.96, texture="stone", seed=8),
    "pine": material("Aiguilles de sapin", (0.045, 0.15, 0.085), 0.95),
    "pine_light": material("Jeunes aiguilles", (0.075, 0.22, 0.12), 0.95),
    "pine_dark": material("Aiguilles dans l'ombre", (0.025, 0.095, 0.058), 0.98),
    "glass": material("Fenêtres éclairées", (0.95, 0.55, 0.20), 0.3, emission=(1, 0.46, 0.12)),
    "gold": material("Décor doré", (0.65, 0.38, 0.11), 0.28, 0.7),
    "red": material("Décor rouge", (0.43, 0.018, 0.025), 0.3, 0.3),
    "light": material("Guirlande", (1, 0.72, 0.32), 0.3, emission=(1, 0.53, 0.13)),
}


class Batch:
    def __init__(self):
        self.verts = []
        self.faces = []
        self.smooth = []

    def add(self, vertices, faces, smooth=False):
        offset = len(self.verts)
        self.verts.extend(vertices)
        self.faces.extend(tuple(offset + index for index in face) for face in faces)
        self.smooth.extend([smooth] * len(faces))


batches = {name: Batch() for name in materials}


def box(name, center, size, rotation=(0, 0, 0)):
    transform = Euler(rotation).to_matrix()
    half = [value / 2 for value in size]
    points = []
    for x, y, z in ((-1, -1, -1), (1, -1, -1), (1, 1, -1), (-1, 1, -1),
                    (-1, -1, 1), (1, -1, 1), (1, 1, 1), (-1, 1, 1)):
        point = transform @ Vector((x * half[0], y * half[1], z * half[2]))
        points.append(tuple(point + Vector(center)))
    batches[name].add(points, ((0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4),
                                (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)))


def ellipsoid(name, center, scale, rings=5, segments=8):
    verts, faces = [], []
    for row in range(rings + 1):
        phi = math.pi * row / rings
        for col in range(segments):
            theta = math.tau * col / segments
            verts.append((center[0] + scale[0] * math.sin(phi) * math.cos(theta),
                          center[1] + scale[1] * math.sin(phi) * math.sin(theta),
                          center[2] + scale[2] * math.cos(phi)))
    for row in range(rings):
        for col in range(segments):
            a = row * segments + col
            b = row * segments + (col + 1) % segments
            faces.append((a, b, b + segments, a + segments))
    batches[name].add(verts, faces, True)


def tapered(name, start, end, radius, tip_radius=0.0, segments=7):
    start, end = Vector(start), Vector(end)
    direction = (end - start).normalized()
    side = direction.cross(Vector((0, 0, 1)))
    if side.length < 0.01:
        side = direction.cross(Vector((0, 1, 0)))
    side.normalize()
    up = direction.cross(side).normalized()
    verts = []
    for point, r in ((start, radius), (end, tip_radius)):
        for i in range(segments):
            angle = math.tau * i / segments
            verts.append(tuple(point + r * (side * math.cos(angle) + up * math.sin(angle))))
    faces = [(i, (i + 1) % segments, (i + 1) % segments + segments, i + segments)
             for i in range(segments)]
    faces += [tuple(reversed(range(segments))), tuple(range(segments, segments * 2))]
    batches[name].add(verts, faces, True)


def ground():
    size, steps = 42, 44
    vertices, faces = [], []
    for row in range(steps + 1):
        for col in range(steps + 1):
            x = size * (col / steps - 0.5)
            y = size * (row / steps - 0.5)
            factor = min(1, max(0, (math.hypot(x, y) - 5) / 5))
            z = -0.07 + factor * (0.34 * math.sin(x * 0.44) * math.cos(y * 0.37) +
                                  0.13 * math.sin(x * 0.9 + y * 0.3))
            vertices.append((x, y, z))
    for row in range(steps):
        for col in range(steps):
            a = row * (steps + 1) + col
            faces.append((a, a + 1, a + steps + 2, a + steps + 1))
    batches["snow"].add(vertices, faces, True)


def house(x, y, scale, wood):
    def b(mat, center, size, rotation=(0, 0, 0)):
        box(mat, (x + center[0] * scale, y + center[1] * scale, center[2] * scale),
            tuple(value * scale for value in size), rotation)

    b("wood_dark", (0, 0, 0.95), (2.1, 1.8, 1.85))
    for side in (-1, 1):
        batches[wood].add(
            [(x - 1.08 * scale, y + side * 0.89 * scale, 1.84 * scale),
             (x + 1.08 * scale, y + side * 0.89 * scale, 1.84 * scale),
             (x, y + side * 0.89 * scale, 2.73 * scale)],
            [(0, 1, 2) if side < 0 else (2, 1, 0)]
        )
    for i in range(13):
        z = 0.17 + i * 0.135
        choice = random.choice([wood, wood, "wood_light", "wood_dark"])
        for side in (-1, 1):
            b(choice, (0, side * 0.91, z), (2.2, 0.12, 0.12))
            b(choice, (side * 1.08, 0, z + 0.025), (0.12, 1.95, 0.12))
    # A shallow porch adds depth and detail around the front door.
    b("wood_dark", (0, -1.33, 0.09), (1.48, 0.88, 0.18))
    b("wood_light", (0, -1.83, 0.055), (1.13, 0.28, 0.11))
    for side in (-1, 1):
        b("wood_dark", (side * 0.62, -1.62, 1.0), (0.1, 0.1, 1.9))
    b("wood_dark", (0, -1.47, 1.95), (1.46, 0.62, 0.12))
    b("snow", (0, -1.47, 2.04), (1.52, 0.68, 0.09))
    # Ridge runs front to back; two layered roof planes carry irregular snow.
    for side in (-1, 1):
        rotation = (0, side * 0.66, 0)
        b("roof", (side * 0.58, 0, 2.32), (1.55, 2.18, 0.15), rotation)
        b("snow", (side * 0.58, 0, 2.42), (1.6, 2.23, 0.11), rotation)
        for i in range(24):
            lx = side * random.uniform(0.13, 1.1)
            ly = random.uniform(-1.06, 1.06)
            lz = 2.81 - abs(lx) * 0.77
            ellipsoid("snow", (x + lx * scale, y + ly * scale, lz * scale),
                      (0.16 * scale, 0.18 * scale, 0.055 * scale))
        for i in range(10):
            py = -1.03 + i * 0.22
            length = random.uniform(0.08, 0.25) * scale
            tapered("snow", (x + side * 1.18 * scale, y + py * scale, 2.0 * scale),
                    (x + side * 1.18 * scale, y + py * scale, 2.0 * scale - length),
                    0.027 * scale, 0.001, 6)
    # Front is toward negative Y, matching the Three.js camera.
    b("wood_dark", (0, -0.98, 0.49), (0.6, 0.15, 0.97))
    for xx in (-0.34, 0.34):
        b("wood_light", (xx, -1.07, 0.53), (0.07, 0.1, 1.12))
    b("wood_light", (0, -1.07, 1.08), (0.75, 0.1, 0.08))
    ellipsoid("gold", (x + 0.18 * scale, y - 1.075 * scale, 0.5 * scale),
              (0.038 * scale,) * 3)
    for wx in (-0.71, 0.71):
        b("wood_dark", (wx, -0.99, 1.16), (0.59, 0.1, 0.66))
        b("glass", (wx, -1.055, 1.16), (0.46, 0.045, 0.52))
        b("wood_light", (wx, -1.09, 1.16), (0.045, 0.05, 0.6))
        b("wood_light", (wx, -1.09, 1.16), (0.52, 0.05, 0.045))
        b("snow", (wx, -1.09, 1.51), (0.63, 0.19, 0.075))
        b("snow", (wx, -1.09, 0.83), (0.65, 0.2, 0.09))
    # Visible side window.
    b("wood_dark", (1.12, 0.12, 1.16), (0.1, 0.68, 0.68))
    b("glass", (1.18, 0.12, 1.16), (0.04, 0.52, 0.53))
    b("wood_light", (1.21, 0.12, 1.16), (0.05, 0.045, 0.58))
    b("wood_light", (1.21, 0.12, 1.16), (0.05, 0.56, 0.045))
    # A stone chimney with uneven bricks.
    b("stone", (-0.62, 0.32, 2.78), (0.4, 0.43, 1.1))
    for i in range(6):
        for j in range(2):
            b("stone_light" if (i + j) % 3 == 0 else "stone",
              (-0.72 + j * 0.21, 0.09, 2.28 + i * 0.17), (0.18, 0.035, 0.13))
    b("snow", (-0.62, 0.32, 3.36), (0.51, 0.54, 0.1))


def tree(x, y, scale, decorated=False, variant=0, distant=False):
    def p(v):
        return (x + v[0] * scale, y + v[1] * scale, v[2] * scale)

    rotation = random.uniform(0, math.tau)
    pine_template = pine_templates[variant + (3 if distant else 0)]
    pine = pine_template.copy()
    pine.data = pine_template.data
    tier = "center" if decorated else ("far" if distant else "near")
    pine.name = f"Fir_{tier}_{variant}"
    pine.location = (x, y, 0)
    pine.rotation_euler.z = rotation
    size = scale * (1, 1.36, 1.76)[variant]
    pine.scale = (size * 2.8, size * 2.8, size * 2.62)
    bpy.context.collection.objects.link(pine)
    pine_objects.append(pine)
    if not decorated and not distant:
        mobile_replacements.append((pine, pine_templates[variant + 3].data))
    if decorated:
        second_layer = pine.copy()
        second_layer.data = pine.data
        second_layer.rotation_euler.z += math.pi * 0.63
        bpy.context.collection.objects.link(second_layer)
        pine_objects.append(second_layer)
        for i in range(65):
            height = random.uniform(0.7, 3.0)
            angle = i * 2.4
            radius = (3.4 - height) / 3.4 * 0.95
            center = p((math.cos(angle) * radius, math.sin(angle) * radius, height))
            kind = "light" if i % 2 else ("red" if i % 4 else "gold")
            r = (0.035 if kind == "light" else 0.06) * scale
            ellipsoid(kind, center, (r, r, r), 5, 8)
        # A small golden star crowns the decorated tree.
        center = p((0, 0, 3.55))
        vertices = []
        for i in range(10):
            angle = math.pi / 2 + i * math.pi / 5
            radius = (0.25 if i % 2 == 0 else 0.105) * scale
            vertices.append((center[0] + math.cos(angle) * radius,
                             center[1], center[2] + math.sin(angle) * radius))
        batches["gold"].add(vertices, [tuple(range(10))])


ground()
house(-2.55, 1.55, 1.03, "redwood")
house(1.65, 2.45, 0.83, "wood")
house(-3.9, -1.05, 0.58, "wood_light")
for index, (x, y, scale, decorated) in enumerate([
    (-4.2, 2.5, 0.85, False), (-0.2, 3.4, 0.7, False),
    (3.9, 1.6, 1.03, False), (4.4, -1.0, 0.66, False),
    (-4.45, -2.45, 0.56, False), (-7.3, 4.8, 1.45, False),
    (6.8, 5.8, 1.8, False), (4.5, 7.6, 1.35, False),
    (-4.5, 8.3, 1.65, False), (-8.1, -1.5, 1.2, False),
    (8.5, -1.5, 1.5, False), (2.35, -0.35, 1.15, True),
]):
    tree(x, y, scale, decorated, variant=0 if decorated else index % 3)

for index, (x, y, scale) in enumerate([
    (-10.0, 4.0, 1.3), (-9.0, 7.5, 1.7), (-6.5, 10.0, 1.4),
    (-1.9, 9.5, 1.5), (1.1, 10.5, 1.6), (7.2, 9.0, 1.4),
    (10.5, 5.5, 1.6), (-10.5, -4.5, 1.25), (10.8, -4.5, 1.35),
]):
    tree(x, y, scale, variant=index % 3, distant=True)

for i in range(75):
    angle = random.uniform(0, math.tau)
    radius = random.uniform(2.4, 7.8)
    x, y = math.cos(angle) * radius, math.sin(angle) * radius
    if abs(x) < 1.2 and y < -1:
        continue
    r = random.uniform(0.07, 0.22)
    ellipsoid("snow", (x, y, 0.015), (r * 1.5, r, r * 0.24), 4, 7)

model_objects = list(pine_objects)
for name, batch in batches.items():
    if not batch.verts:
        continue
    geometry = bpy.data.meshes.new(name)
    geometry.from_pydata(batch.verts, [], batch.faces)
    geometry.update()
    if name in {"snow", "wood", "wood_dark", "wood_light", "redwood", "roof", "stone", "stone_light"}:
        uv = geometry.uv_layers.new(name="Surface")
        for polygon in geometry.polygons:
            normal = polygon.normal
            axis = max(range(3), key=lambda index: abs(normal[index]))
            guide = Vector((0, 1, 0)) if axis == 0 else Vector((1, 0, 0))
            tangent = (guide - normal * guide.dot(normal)).normalized()
            bitangent = normal.cross(tangent).normalized()
            if (axis == 2 and bitangent.y < 0) or (axis != 2 and bitangent.z < 0):
                bitangent.negate()
            for index in polygon.loop_indices:
                vertex = geometry.vertices[geometry.loops[index].vertex_index].co
                repeat = 0.18 if name == "snow" else 0.7
                uv.data[index].uv = (vertex.dot(tangent) * repeat, vertex.dot(bitangent) * repeat)
    obj = bpy.data.objects.new(name, geometry)
    bpy.context.collection.objects.link(obj)
    geometry.materials.append(materials[name])
    for polygon, smooth in zip(geometry.polygons, batch.smooth):
        polygon.use_smooth = smooth
    model_objects.append(obj)

# The .blend file contains lighting and a camera for editing or rendering.
world = bpy.context.scene.world
world.color = (0.035, 0.055, 0.08)
bpy.ops.object.light_add(type="AREA", location=(1, -6, 9))
bpy.context.object.data.energy = 1200
bpy.context.object.data.color = (0.65, 0.78, 1)
bpy.context.object.data.shape = "DISK"
bpy.context.object.data.size = 9
bpy.ops.object.light_add(type="POINT", location=(-2.2, -1.1, 2.3))
bpy.context.object.data.energy = 180
bpy.context.object.data.color = (1, 0.53, 0.22)
bpy.ops.object.camera_add(location=(10, -16, 6.7))
camera = bpy.context.object
camera.rotation_euler = (Vector((0, 0, 1.3)) - camera.location).to_track_quat("-Z", "Y").to_euler()
camera.data.lens = 55
bpy.context.scene.camera = camera
bpy.context.scene.render.engine = "CYCLES"
bpy.context.scene.cycles.samples = 24
bpy.context.scene.cycles.use_denoising = False
bpy.context.scene.render.resolution_x = 900
bpy.context.scene.render.resolution_y = 900
bpy.context.scene.render.resolution_percentage = 100

bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(BLEND))
bpy.ops.object.select_all(action="DESELECT")
for obj in model_objects:
    obj.select_set(True)
bpy.context.view_layer.objects.active = model_objects[0]
bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", use_selection=True,
                          export_apply=False, export_materials="EXPORT")
original_geometry = [(obj, obj.data) for obj, _ in mobile_replacements]
for obj, geometry in mobile_replacements:
    obj.data = geometry
bpy.ops.export_scene.gltf(filepath=str(MOBILE_GLB), export_format="GLB", use_selection=True,
                          export_apply=False, export_materials="EXPORT")
for obj, geometry in original_geometry:
    obj.data = geometry
if PREVIEW:
    bpy.context.scene.render.filepath = str(PREVIEW)
    bpy.ops.render.render(write_still=True)
print("VILLAGE_EXPORTED", GLB, os.path.getsize(GLB))
print("MOBILE_EXPORTED", MOBILE_GLB, os.path.getsize(MOBILE_GLB))
