"""Builds the 64 landmark models.
blender -b --factory-startup -P tools/atlas/build.py -- <slug ...|all> [--glb] [--shot DIR] [--az 25] [--el 9]
--glb writes assets/atlas/models/<slug>.glb (Draco); --shot renders a quick check picture."""
import bpy, sys, os, json, math, time
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
sys.dont_write_bytecode = True
import kit, sites

MATS = json.load(open(f'{ROOT}/assets/atlas/materials.json'))


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def material(name):
    d = MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.use_backface_culling = False
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Roughness'].default_value = d['rough']
    b.inputs['Metallic'].default_value = d.get('metal', 0)
    vc = nt.nodes.new('ShaderNodeVertexColor')
    vc.layer_name = 'Col'
    mix = nt.nodes.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.blend_type = 'MULTIPLY'
    mix.inputs[0].default_value = 1
    nt.links.new(vc.outputs[0], mix.inputs[6])
    mix.inputs[7].default_value = (*kit.hexc(d.get('color', '#ffffff')), 1)
    if 'tex' in d:
        uv = nt.nodes.new('ShaderNodeTexCoord')
        mp = nt.nodes.new('ShaderNodeMapping')
        s = 1 / d['scale']
        mp.inputs['Scale'].default_value = (s, s, s)
        nt.links.new(uv.outputs['UV'], mp.inputs[0])
        for kind in ('col', 'nor'):
            t = nt.nodes.new('ShaderNodeTexImage')
            t.image = bpy.data.images.load(f"{ROOT}/assets/atlas/tex/{d['tex']}_{kind}.webp", check_existing=True)
            nt.links.new(mp.outputs[0], t.inputs[0])
            if kind == 'col':
                nt.links.new(t.outputs[0], mix.inputs[7])
            else:
                t.image.colorspace_settings.name = 'Non-Color'
                nm = nt.nodes.new('ShaderNodeNormalMap')
                nm.inputs['Strength'].default_value = d.get('normal', 1)
                nt.links.new(t.outputs[0], nm.inputs['Color'])
                nt.links.new(nm.outputs[0], b.inputs['Normal'])
    if d.get('flag'):        # green field, red disc
        uv = nt.nodes.new('ShaderNodeTexCoord')
        dist = nt.nodes.new('ShaderNodeVectorMath')
        dist.operation = 'DISTANCE'
        sc = nt.nodes.new('ShaderNodeVectorMath')
        sc.operation = 'MULTIPLY'
        sc.inputs[1].default_value = (10, 6, 0)
        nt.links.new(uv.outputs['UV'], sc.inputs[0])
        nt.links.new(sc.outputs[0], dist.inputs[0])
        dist.inputs[1].default_value = (4.5, 3, 0)
        lt = nt.nodes.new('ShaderNodeMath')
        lt.operation = 'LESS_THAN'
        lt.inputs[1].default_value = 2
        nt.links.new(dist.outputs['Value'], lt.inputs[0])
        mx = nt.nodes.new('ShaderNodeMix')
        mx.data_type = 'RGBA'
        mx.inputs[6].default_value = (*kit.hexc('#006a4e'), 1)
        mx.inputs[7].default_value = (*kit.hexc('#f42a41'), 1)
        nt.links.new(lt.outputs[0], mx.inputs[0])
        nt.links.new(mx.outputs[2], b.inputs['Base Color'])
    else:
        nt.links.new(mix.outputs[2], b.inputs['Base Color'])
    return m


def build(slug):
    k = kit.Kit(seed=sum(map(ord, slug)))
    sites.SITES[slug](k)
    objs, lo, hi = k.finish()
    for o in objs:
        o.data.materials.clear()
        nm = o.name.split('.')[0]
        o.data.materials.append(bpy.data.materials.get(nm + '_full') or named(nm))
    return objs, lo, hi


def named(nm):
    m = material(nm)
    m.name = nm + '_full'
    return m


def export(slug, objs):
    """Only names and colours go in the file; the page adds the shared textures itself."""
    keep = []
    for o in objs:
        nm = o.name.split('.')[0]
        keep.append(o.data.materials[0])
        p = bpy.data.materials.get('x_' + nm) or bpy.data.materials.new('x_' + nm)
        o.data.materials[0] = p
        if MATS[nm].get('tex'):
            uv = o.data.uv_layers[0].data
            s = 1 / MATS[nm]['scale']
            import numpy as np
            a = np.empty(len(uv) * 2, 'f')
            uv.foreach_get('uv', a)
            uv.foreach_set('uv', a * s)
        o.select_set(True)
    path = f'{ROOT}/assets/atlas/models/{slug}.glb'
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_apply=False,
                              export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_normals=True, export_texcoords=True,
                              export_materials='EXPORT', export_image_format='NONE', export_animations=False, export_skins=False, export_morph=False,
                              export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=7,
                              export_draco_position_quantization=14, export_draco_normal_quantization=8,
                              export_draco_texcoord_quantization=13, export_draco_color_quantization=8)
    return os.path.getsize(path)


def shot(slug, lo, hi, out, az, el, res=(960, 640), samples=24):
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_EEVEE'
    sc.eevee.taa_render_samples = samples
    try:
        sc.eevee.use_raytracing = True
    except Exception:
        pass
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Medium High Contrast'
    w = bpy.data.worlds.new('w')
    sc.world = w
    w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
    e = w.node_tree.nodes.new('ShaderNodeTexEnvironment')
    e.image = bpy.data.images.load(os.environ.get('ATLAS_HDRI', f'{ROOT}/assets/atlas/hdri/day.hdr'))
    w.node_tree.links.new(e.outputs[0], bg.inputs[0])
    bg.inputs[1].default_value = .9
    s = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
    s.data.energy = 3.2
    s.data.angle = .02
    s.data.color = (1, .93, .82)
    s.rotation_euler = (math.radians(50), 0, math.radians(-38))
    sc.collection.objects.link(s)
    c = Vector(((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (max(0, lo[2]) + hi[2]) / 2 * .92))
    R = max(hi[0] - lo[0], (hi[2] - lo[2]) * 1.45, (hi[1] - lo[1]) * .8)
    me = bpy.data.meshes.new('g')
    G = R * 6
    zg = min(0, lo[2]) if lo[2] < -.5 else 0
    me.from_pydata([(-G, -G, zg), (G, -G, zg), (G, G, zg), (-G, G, zg)], [], [(0, 1, 2, 3)])
    g = bpy.data.objects.new('g', me)
    gm = bpy.data.materials.new('g')
    gm.use_nodes = True
    next(n for n in gm.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs[0].default_value = (.16, .2, .07, 1)
    me.materials.append(gm)
    sc.collection.objects.link(g)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    cam.data.lens = 42
    cam.data.clip_end = 5000
    d = R * 1.42 + (hi[1] - lo[1]) * .35
    a, b = math.radians(az), math.radians(el)
    cam.location = c + Vector((math.sin(a) * math.cos(b), -math.cos(a) * math.cos(b), math.sin(b))) * d
    cam.rotation_euler = (c - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.collection.objects.link(cam)
    sc.camera = cam
    sc.render.image_settings.file_format = 'JPEG'
    sc.render.filepath = f'{out}/{slug}.jpg'
    bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    av = sys.argv[sys.argv.index('--') + 1:]

    def opt(n, d):
        if n in av:
            i = av.index(n)
            v = av[i + 1]
            del av[i:i + 2]
            return type(d)(v)
        return d
    out = opt('--shot', '')
    az, el = opt('--az', 25.0), opt('--el', 9.0)
    glb = '--glb' in av
    slugs = [a for a in av if not a.startswith('--')]
    if slugs == ['all']:
        slugs = list(sites.SITES)
    for s in slugs:
        t = time.time()
        reset()
        try:
            objs, lo, hi = build(s)
        except Exception:
            import traceback
            print('FAIL', s)
            traceback.print_exc()
            continue
        tris = sum(len(p.vertices) - 2 for o in objs for p in o.data.polygons)
        msg = f'OK {s} tris={tris} mats={len(objs)} size={[round(hi[i]-lo[i],1) for i in range(3)]}'
        if out:
            os.makedirs(out, exist_ok=True)
            shot(s, lo, hi, out, az, el)
        if glb:
            for n in ('g',):
                if n in bpy.data.objects:
                    bpy.data.objects[n].select_set(False)
            msg += f' glb={export(s, objs) // 1024}K'
            os.makedirs(f'{HERE}/bounds', exist_ok=True)
            json.dump(dict(lo=[round(v, 2) for v in lo], hi=[round(v, 2) for v in hi], tris=tris), open(f'{HERE}/bounds/{s}.json', 'w'))
        print(msg, f'{time.time() - t:.1f}s', flush=True)
