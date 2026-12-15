"""Run from project root with blender -b -t 2 --factory-startup -P scripts/coast.py."""
import bpy
import bmesh
from math import sin, cos, tau
from pathlib import Path
from random import Random
from mathutils import Matrix

bpy.ops.wm.read_factory_settings(use_empty=True)
rng = Random(43)
u = rng.uniform
bm = bmesh.new()
paint = bm.verts.layers.color.new("Tint")


def tint(v, color, shade=1):
    v[paint] = [min(1, c / 255 * shade) for c in bytes.fromhex(color)] + [1]


def stone(x, y, h, a, b, c, color, detail=1, tilt=0):
    transform = (Matrix.Translation((x, y, h)) @ Matrix.Rotation(tilt, 4, 'Y')
                 @ Matrix.Diagonal((a, b, c, 1)) @ Matrix.Rotation(u(0, tau), 4, 'Z'))
    verts = bmesh.ops.create_icosphere(bm, subdivisions=detail, radius=1, matrix=transform)['verts']
    for v in verts:
        tint(v, color, .89 + .19 * (v.co.z-h)/c)


def shelf(x, y, radius):
    profile = [(0.01, -.105, '93c859'), (.87, -.105, 'a7d958'), (.99, -.16, '86ca50'),
               (1.01, -.34, '519644'), (1, -.43, '59603d'), (1, -.44, 'f5cb8a'),
               (1.035, -.94, 'ce8657'), (1.055, -1.38, 'efb971'), (1.08, -1.55, 'ffe5a1'),
               (1.10, -1.58, 'fffbed'), (1.11, -1.59, '48dec3'),
               (1.16, -1.62, '26caba'), (1.175, -1.63, 'b4fff1'),
               (1.19, -1.64, '27cabe'), (1.24, -1.72, '1599ad')]
    count = 52
    noise = [u(-.03, .03) for _ in range(count)]
    last = []
    for r, h, col in profile:
        ring = []
        for i in range(count):
            t = i*tau/count
            d = radius*r*(1 + noise[i] + .022*sin(5*t+x) + .018*cos(3*t+y))
            v = bm.verts.new((x+d*cos(t), y+d*sin(t), h))
            tint(v, col, u(.97,1.03))
            ring.append(v)
        if not last:
            bm.faces.new(ring)
        if last:
            for i in range(count):
                bm.faces.new((last[i-1], ring[i-1], ring[i], last[i]))
        last = ring



for x,y,r,fruit in [(0,0,6.35,'ff7140'),(-11.5,8.2,5.1,'ffb335'),(11.5,8.2,5.1,'76ca94'),
                    (-11.5,-8.2,5.1,'ff7649'),(11.5,-8.2,5.1,'ffcb3a')]:
    shelf(x,y,r)
    for i in range(32):
        t = i*tau/32
        a,b = cos(t),sin(t)
        if rng.random()<.64:
            s = u(.34,.86)
            stone(x+a*r,y+b*r,-1.02,s,s,s*1.09,rng.choice(['80605c','ad7562','795459','df985e']))
        if i%7==0:
            stone(x+a*r*1.17,y+b*r*1.17,-1.58,.44,.35,.44,'866461')
        if b<-.8 and abs(a)<.4:
            continue
        X,Y = x+a*r*.915,y+b*r*.915
        s = u(.22,.49) * (1.55 if b>0 else .85)
        for j,col in enumerate(['14735a','39ae54','94d53d']):
            stone(X+j*.22,Y-.06*j,.04,s,s*.85,s*u(.75,1.5),col,2 if j==0 else 1)
        for j in range(3):
            stone(X+u(-.29,.29),Y-.25,s*.64+u(0,.16),.108,.11,.12,fruit if j else 'fff5ca')
    for side in [-1,1]:
        for j,(a,b,s) in enumerate([(.84,.12,1.05),(.73,.46,1.38),(.54,.71,.86),(.87,-.15,.63)]):
            X,Y = x+side*a*r,y+b*r
            s *= u(.89,1.13)
            stone(X,Y,.67*s,.21*s,.2*s,.93*s,'824729',2,side*.14)
            for k,col in enumerate(['147e59','41b541',fruit if j==2 else '86d243']):
                size = (.83-k*.11)*s
                stone(X+side*s*(.19-k*.12),Y,.98*s+k*.51*s,size,size,.89*s,col,2)
            for k in range(5):
                stone(X+u(-.52,.52)*s,Y-.59*s,u(1.27,1.82)*s,.12,.12,.14,fruit)

mesh = bpy.data.meshes.new("Orchards")
bm.to_mesh(mesh)
bm.free()
obj = bpy.data.objects.new("Orchards", mesh)
bpy.context.collection.objects.link(obj)
bpy.ops.export_scene.gltf(filepath=str(Path.cwd()/'public/assets/models/coast.glb'),
                          export_vertex_color='ACTIVE', export_materials='NONE', export_normals=False)

