# Builds the rubber stamp and ink pad and saves them as public/models/stamp.glb.
# Run inside Blender. Blender's Z axis is "up"; the glb export turns it into the
# Y-up that Three.js uses.
import bpy, math

root = "/Users/rorymac/repos/taichung-night-market-guide/"
bpy.ops.wm.read_homefile(use_empty=True)
scene = bpy.context.scene

def material(name, colour, roughness, metallic=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = colour
    b.inputs["Roughness"].default_value = roughness
    b.inputs["Metallic"].default_value = metallic
    return m

wood = material("wood", (0.28, 0.11, 0.035, 1), 0.35)
brass = material("brass", (0.75, 0.5, 0.18, 1), 0.3, 1.0)
rubber = material("rubber", (0.35, 0.015, 0.008, 1), 0.7)
tin = material("tin", (0.02, 0.025, 0.04, 1), 0.35, 0.6)
ink = material("ink", (0.45, 0.02, 0.01, 1), 0.9)

# A lathe: a side outline (radius, height) spun around the upright axis.
def lathe(name, outline, mat, steps=48):
    verts, faces = [], []
    for k in range(steps):
        a = 2 * math.pi * k / steps
        verts += [(r * math.cos(a), r * math.sin(a), z) for r, z in outline]
    n = len(outline)
    for k in range(steps):
        for i in range(n - 1):
            p, q = k * n + i, ((k + 1) % steps) * n + i
            faces.append((p, q, q + 1, p + 1))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    for poly in mesh.polygons:
        poly.use_smooth = True
    mesh.set_sharp_from_angle(angle=math.radians(35))
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    return obj

# Parts hang from one empty object, so the web page can move them as a group.
def group(name, parts):
    holder = bpy.data.objects.new(name, None)
    scene.collection.objects.link(holder)
    for part in parts:
        part.parent = holder
    return holder

# The stamp: rubber face, wooden block, brass collar, turned handle. Its origin
# is at the bottom of the rubber, so y = 0 in the web page means "touching".
group("stamp", [
    lathe("rubber", [(0, 0), (1.08, 0), (1.12, 0.04), (1.12, 0.16), (0, 0.16)], rubber),
    lathe("block", [(0, 0.16), (1.18, 0.16), (1.2, 0.2), (1.2, 0.5), (1.1, 0.62), (0.5, 0.7), (0, 0.7)], wood),
    lathe("collar", [(0, 0.68), (0.42, 0.68), (0.44, 0.74), (0.4, 0.86), (0, 0.86)], brass),
    lathe("handle", [(0, 0.84), (0.34, 0.86), (0.26, 1.15), (0.28, 1.4), (0.46, 1.65), (0.55, 1.9),
                     (0.5, 2.12), (0.3, 2.28), (0, 2.32)], wood),
])
group("inkpad", [
    lathe("tin", [(0, 0), (1.3, 0), (1.36, 0.05), (1.36, 0.26), (1.3, 0.3), (1.2, 0.3), (1.2, 0.2), (0, 0.2)], tin),
    lathe("felt", [(0, 0.2), (1.18, 0.2), (1.18, 0.27), (1.1, 0.3), (0, 0.3)], ink),
])

bpy.ops.wm.save_as_mainfile(filepath=root + "3d/stamp.blend")
# The exporter needs to know which window it is working in.
window = bpy.context.window_manager.windows[0]
with bpy.context.temp_override(window=window, screen=window.screen):
    bpy.ops.export_scene.gltf(filepath=root + "public/models/stamp.glb", export_format="GLB")
