import json,os,urllib.request as u
from concurrent.futures import ThreadPoolExecutor as X
A='/home/claude/whatif/assets/ph/'; H={'User-Agent':'zakvid/1.0'}
def J(n): return json.load(u.urlopen(u.Request('https://api.polyhaven.com/files/'+n,headers=H)))
def g(a):
    url,p=a; os.makedirs(os.path.dirname(p),exist_ok=True)
    if not os.path.exists(p): open(p,'wb').write(u.urlopen(u.Request(url,headers=H)).read())
def tex(n):
    try:
        d=J(n); [g((d[k]['1k']['jpg']['url'],A+n+'_'+s+'.jpg')) for k,s in (('Diffuse','diff'),('nor_gl','nor'),('arm','arm')) if k in d]; return n,os.path.exists(A+n+'_arm.jpg')
    except Exception as e: return n,str(e)
def mod(n):
    try:
        q=J(n)['gltf']['1k']['gltf']; g((q['url'],A+n+'/m.gltf')); [g((v['url'],A+n+'/'+k)) for k,v in q['include'].items()]; return n,1
    except Exception as e: return n,str(e)
T='cobblestone_large_01 volcanic_rock_tiles cobblestone_05 patterned_cobblestone_02 plastered_wall_04 red_plaster_weathered yellow_plaster worn_plaster_wall damaged_plaster rough_plaster_brick_04 clay_roof_tiles_02 stone_wall_05 old_mosaic_floor gravel_floor_02 bicolour_gravel coral_gravel gray_rocks rock_face_03 aerial_rocks_02 castle_brick_02_red mixed_brick_wall marble_01 brown_planks_05 rough_wood old_wood_floor wood_table_001 fabric_pattern_05 rough_linen cotton_jersey hessian_230'.split()
M='antique_ceramic_vase_01 ceramic_vase_01 ceramic_vase_02 ceramic_vase_03 ceramic_vase_04 brass_diya_lantern brass_vase_02 jug_01 food_pomegranate_01 food_apple_01 wicker_basket_01 wicker_basket_02 wooden_bowl_01 marble_bust_01 wine_barrel_01 wooden_crate_02 painted_wooden_bench planter_pot_clay potted_plant_04 moon_rock_02 wooden_barrels_01'.split()
with X(8) as e:
    print(list(e.map(tex,T))); print(list(e.map(mod,M)))
d=J('kloofendal_48d_partly_cloudy_puresky')['hdri']['1k']['hdr']; g((d['url'],A+'day.hdr'))
