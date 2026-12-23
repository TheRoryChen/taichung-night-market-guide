# Builds and renders the two leather cover pictures. Run inside Blender.

import bpy, math, random, os
random.seed(7)
bpy.ops.wm.read_homefile(use_empty=True)
sc = bpy.context.scene
W,H = 3.0, 4.0
root = "/Users/rorymac/repos/taichung-night-market-guide/"

def leather(name, worn):
    m = bpy.data.materials.new(name); m.use_nodes=True
    nt=m.node_tree; L=nt.links.new
    b = next(n for n in nt.nodes if n.type=="BSDF_PRINCIPLED")
    co = nt.nodes.new("ShaderNodeTexCoord")
    def noise(scale, detail=6, rough=0.6, stretch=(1,1,1), rot=0):
        # Turn first, then stretch: one Mapping node would do it the other way
        # round and every streak would stay horizontal.
        turn=nt.nodes.new("ShaderNodeMapping"); turn.inputs["Rotation"].default_value=(0,0,rot)
        L(co.outputs["Object"], turn.inputs["Vector"])
        mp=nt.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value=stretch
        L(turn.outputs["Vector"], mp.inputs["Vector"])
        n=nt.nodes.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value=scale; n.inputs["Detail"].default_value=detail; n.inputs["Roughness"].default_value=rough
        L(mp.outputs["Vector"], n.inputs["Vector"]); return n.outputs["Fac"]
    def ramp(src, stops):
        r=nt.nodes.new("ShaderNodeValToRGB"); e=r.color_ramp.elements
        while len(e)<len(stops): e.new(0.5)
        for el,(p,c) in zip(e,stops): el.position=p; el.color=c
        L(src, r.inputs["Fac"]); return r.outputs["Color"]
    def math_(op,a,bb=None):
        n=nt.nodes.new("ShaderNodeMath"); n.operation=op; n.use_clamp=True
        for i,v in enumerate([a,bb]):
            if v is None: continue
            if isinstance(v,(int,float)): n.inputs[i].default_value=v
            else: L(v,n.inputs[i])
        return n.outputs[0]
    def mix(fac, a, colour):
        n=nt.nodes.new("ShaderNodeMix"); n.data_type="RGBA"
        L(fac, n.inputs[0]); L(a, n.inputs[6]); n.inputs[7].default_value=colour; return n.outputs[2]
    # Photographed leather from Poly Haven (public domain).
    uv=nt.nodes.new("ShaderNodeMapping"); uv.inputs["Scale"].default_value=(0.42,0.42,1)
    L(co.outputs["Object"], uv.inputs["Vector"])
    def picture(file, data=False):
        t=nt.nodes.new("ShaderNodeTexImage"); t.image=bpy.data.images.load(root+"3d/textures/"+file, check_existing=True)
        if data: t.image.colorspace_settings.name="Non-Color"
        L(uv.outputs["Vector"], t.inputs["Vector"]); return t.outputs["Color"]
    # Darken and warm the photo so the gold lettering stands out.
    tint=nt.nodes.new("ShaderNodeMix"); tint.data_type="RGBA"; tint.blend_type="MULTIPLY"
    tint.inputs[0].default_value=1.0; L(picture("brown_leather_Diffuse.jpg"), tint.inputs[6])
    tint.inputs[7].default_value=(0.75,0.55,0.46,1); col=tint.outputs[2]
    black=(0,0,0,1)
    if worn:
        sep=nt.nodes.new("ShaderNodeSeparateXYZ"); L(co.outputs["Object"], sep.inputs[0])
        ex=math_("DIVIDE", math_("ABSOLUTE", sep.outputs["X"]), W/2)
        ey=math_("DIVIDE", math_("ABSOLUTE", sep.outputs["Y"]), H/2)
        edge=math_("MAXIMUM", math_("POWER",ex,6.0), math_("POWER",ey,8.0))
        rub=math_("MULTIPLY", math_("ADD", edge, 0.12), ramp(noise(3.5,10,0.75),[(0.42,black),(0.62,(1,1,1,1))]))
        col = mix(rub, col, (0.52,0.31,0.15,1))
        col = mix(ramp(noise(0.9,5,0.6),[(0.48,black),(0.72,(0.75,0.75,0.75,1))]), col, (0.33,0.17,0.08,1))
        # A few short scratches, only in some patches and at different angles.
        for rot,size in ((0.6,4.0),(-0.9,5.0),(1.8,4.5)):
            lines = ramp(noise(size,1,0.3,(0.3,4.0,1),rot),[(0.70,black),(0.715,(1,1,1,1))])
            patches = ramp(noise(1.1+rot*0.2,2,0.5),[(0.50,black),(0.60,(0.8,0.8,0.8,1))])
            col = mix(math_("MULTIPLY", lines, patches), col, (0.6,0.4,0.22,1))
        col = mix(ramp(noise(1.7,4,0.55,(1.4,1,1),0.3),[(0.6,black),(0.72,(0.7,0.7,0.7,1))]), col, (0.045,0.018,0.008,1))
        col = mix(math_("MULTIPLY", edge, 0.45), col, (0.05,0.02,0.01,1))
    L(col, b.inputs["Base Color"])
    L(picture("brown_leather_Rough.jpg", True), b.inputs["Roughness"])
    normal=nt.nodes.new("ShaderNodeNormalMap"); normal.inputs["Strength"].default_value=1.3
    L(picture("brown_leather_nor_gl.jpg", True), normal.inputs["Color"])
    bump2=nt.nodes.new("ShaderNodeBump"); bump2.inputs["Strength"].default_value=0.6 if worn else 0.25; bump2.inputs["Distance"].default_value=0.08
    L(noise(3,6,0.6), bump2.inputs["Height"]); L(normal.outputs["Normal"], bump2.inputs["Normal"])
    L(bump2.outputs["Normal"], b.inputs["Normal"])
    m.use_fake_user=True
    return m

def bsdf(m): return next(n for n in m.node_tree.nodes if n.type=="BSDF_PRINCIPLED")
def simple(name, colour, rough, metal=0):
    m=bpy.data.materials.new(name); m.use_nodes=True
    b=bsdf(m); b.inputs["Base Color"].default_value=colour; b.inputs["Roughness"].default_value=rough; b.inputs["Metallic"].default_value=metal
    return m

mats = {False: leather("leather_new", False), True: leather("leather_worn", True)}
thread = simple("thread",(0.62,0.42,0.2,1),0.7)
groove = simple("groove",(0.045,0.016,0.007,1),0.6)
brass = simple("brass",(0.75,0.5,0.18,1),0.28,1)

def obj(name, verts, faces, mat):
    me=bpy.data.meshes.new(name); me.from_pydata(verts,[],faces); me.update()
    o=bpy.data.objects.new(name,me); sc.collection.objects.link(o); me.materials.append(mat); return o
cover = obj("cover", [(-W/2-.02,-H/2-.02,0),(W/2+.02,-H/2-.02,0),(W/2+.02,H/2+.02,0),(-W/2-.02,H/2+.02,0)], [(0,1,2,3)], mats[False])

def curve(name, pts, radius, mat, z, cyclic=False):
    cu=bpy.data.curves.new(name,"CURVE"); cu.dimensions="3D"; cu.bevel_depth=radius; cu.bevel_resolution=3; cu.use_fill_caps=True
    sp=cu.splines.new("POLY"); sp.points.add(len(pts)-1)
    for p,(x,y) in zip(sp.points,pts): p.co=(x,y,z,1)
    sp.use_cyclic_u=cyclic
    o=bpy.data.objects.new(name,cu); sc.collection.objects.link(o); cu.materials.append(mat); return o

curve("groove",[(-W/2+.3,-H/2),(-W/2+.3,H/2)],0.025,groove,0.0)
x0,x1,y0,y1 = -W/2+.42, W/2-.14, -H/2+.14, H/2-.14
for i,(a,b) in enumerate([((x0,y0),(x1,y0)),((x1,y0),(x1,y1)),((x1,y1),(x0,y1)),((x0,y1),(x0,y0))]):
    (ax,ay),(bx,by)=a,b; n=int(math.hypot(bx-ax,by-ay)/0.13)
    for k in range(n):
        t0,t1=(k+0.2)/n,(k+0.8)/n
        curve("stitch_%d_%d"%(i,k),[(ax+(bx-ax)*t0, ay+(by-ay)*t0),(ax+(bx-ax)*t1, ay+(by-ay)*t1)],0.012,thread,0.02)
X=W/2
obj("corner_top",[(X,H/2,.035),(X-.46,H/2,.035),(X,H/2-.46,.035)],[(0,1,2)],brass)
obj("corner_bot",[(X,-H/2,.035),(X,-H/2+.46,.035),(X-.46,-H/2,.035)],[(0,1,2)],brass)
def circle(r,cx,cy,n=96): return [(cx+r*math.cos(2*math.pi*k/n), cy+r*math.sin(2*math.pi*k/n)) for k in range(n)]
cx,cy=0.12,-0.72
curve("ring1",circle(.56,cx,cy),0.022,brass,0.012,True)
curve("ring2",circle(.47,cx,cy),0.008,brass,0.012,True)
curve("hill",[(cx-.34,cy-.17),(cx-.1,cy+.14),(cx+.02,cy),(cx+.14,cy+.2),(cx+.36,cy-.17)],0.016,brass,0.012,True)
curve("sun",circle(.07,cx-.17,cy+.21,32),0.012,brass,0.012,True)

cam=bpy.data.cameras.new("cam"); cam.type="ORTHO"; cam.ortho_scale=H
c=bpy.data.objects.new("cam",cam); c.location=(0,0,6); sc.collection.objects.link(c); sc.camera=c
def sun(name,rx,ry,e,colour,angle):
    l=bpy.data.lights.new(name,"SUN"); l.energy=e; l.color=colour; l.angle=angle
    o=bpy.data.objects.new(name,l); o.rotation_euler=(rx,ry,0); sc.collection.objects.link(o)
sun("key",math.radians(-42),math.radians(-35),3.2,(1,0.94,0.85),0.3)
sun("fill",math.radians(30),math.radians(45),0.9,(0.8,0.86,1),1.0)
wd=bpy.data.worlds.new("w"); sc.world=wd; wd.use_nodes=True
bg=next(n for n in wd.node_tree.nodes if n.type=="BACKGROUND"); bg.inputs[0].default_value=(0.35,0.33,0.3,1); bg.inputs[1].default_value=0.6
sc.render.engine="CYCLES"
sc.cycles.samples=96; sc.cycles.use_denoising=True
sc.render.resolution_x=1200; sc.render.resolution_y=1600
sc.view_settings.view_transform="Standard"
sc.render.image_settings.file_format="JPEG"; sc.render.image_settings.quality=84
os.makedirs(root+"3d",exist_ok=True)
for worn,name in ((False,"cover-new"),(True,"cover-worn")):
    cover.data.materials[0]=mats[worn]
    if worn:
        bsdf(thread).inputs["Base Color"].default_value=(0.3,0.2,0.1,1)
        bsdf(brass).inputs["Base Color"].default_value=(0.42,0.3,0.14,1)
        bsdf(brass).inputs["Roughness"].default_value=0.5
        for o in sc.collection.objects:
            if o.name.startswith("stitch") and random.random()<0.07: o.hide_render=True
    sc.render.filepath=root+"public/images/"+name+".jpg"
    bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=root+"3d/scrapbook.blend")
