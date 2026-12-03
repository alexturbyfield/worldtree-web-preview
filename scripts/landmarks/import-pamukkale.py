"""Reconstruct a terraced surface from rim traces in Taveneaux's Pamukkale 30.
Usage: python scripts/landmarks/import-pamukkale.py <licensed original JPG>
Coordinates are in the 990 x 543 study frame. Levels are estimated local units.
"""
import argparse
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.interpolate import splprep, splev
from scipy.ndimage import gaussian_filter, distance_transform_edt

# Follow individual spill lips and their indentations rather than fitting ellipses.
pools = [
 (1.25,[(-125,578),(-83,382),(32,359),(93,353),(154,337),(208,317),(274,307),(350,298),(326,325),(341,337),(295,367),(234,384),(172,413),(141,440),(108,467),(82,498),(28,530)]),
 (1.40,[(171,416),(217,392),(301,371),(333,344),(341,321),(392,315),(454,303),(488,308),(503,325),(490,342),(460,353),(467,380),(449,398),(407,405),(372,423),(381,439),(343,454),(282,466),(257,454),(216,447)]),
 (1.67,[(340,314),(354,295),(392,283),(418,273),(447,275),(456,286),(497,289),(490,301),(454,306),(418,310)]),
 (1.03,[(-73,368),(-12,297),(67,281),(120,279),(160,267),(184,271),(182,285),(219,290),(261,285),(270,298),(215,312),(160,331),(111,349),(34,352)]),
 (1.84,[(494,290),(525,281),(507,270),(520,254),(561,255),(615,264),(672,273),(709,278),(704,301),(682,310),(686,322),(638,334),(568,329),(512,322),(509,307)]),
 (1.59,[(457,354),(481,342),(513,340),(549,348),(590,348),(561,365),(545,379),(501,377),(474,369)]),
 (1.46,[(566,378),(600,368),(622,377),(642,391),(681,397),(731,406),(751,420),(749,444),(718,450),(680,444),(644,435),(612,418),(604,404),(580,395)]),
 (1.71,[(643,342),(679,333),(697,327),(736,342),(748,354),(710,366),(663,359)]),
 (1.82,[(768,311),(784,286),(827,283),(869,291),(905,303),(946,311),(941,320),(888,319),(836,315)]),
 (2.33,[(342,226),(390,222),(427,229),(479,233),(531,237),(582,242),(628,247),(676,248),(682,258),(643,260),(602,254),(562,253),(519,249),(480,244),(421,241),(372,235)]),
 (2.75,[(428,201),(490,198),(536,202),(594,201),(644,210),(711,213),(770,224),(861,231),(906,245),(970,264),(931,268),(836,266),(748,259),(704,248),(747,242),(696,234),(625,228),(559,221),(487,214)]),
 (2.00,[(245,246),(282,239),(325,240),(318,257),(300,266),(258,262),(228,252)]),
 (2.13,[(340,239),(375,236),(407,239),(439,243),(467,250),(451,256),(396,252),(359,249)]),
 (3.10,[(470,181),(523,177),(591,178),(640,182),(664,186),(633,188),(580,186),(525,189),(487,187)]),
 (3.37,[(576,165),(627,163),(706,166),(781,170),(809,177),(756,175),(690,172),(634,170)]),
 (3.06,[(684,183),(711,180),(771,182),(814,187),(848,193),(805,192),(748,190)]),
]
# Grid extends outside the hero frame for orbiting and for an uninterrupted rim.
left,top,right,bottom,step=-460,135,1450,890,2
u,v = np.meshgrid(np.arange(left,right+1,step),np.arange(top,bottom+1,step))
shape=u.shape

def curve(points):
    p=np.array(points,dtype=float)
    spline,_=splprep(np.vstack([p,p[:1]]).T,s=0,per=True,k=2)
    return np.stack(splev(np.linspace(0,1,300),spline),axis=1)

def bake(photo,out):
    rng=np.random.default_rng(512)
    image=np.asarray(Image.open(photo).convert('RGB').resize((1980,1086),Image.Resampling.LANCZOS))/255.
    grey=image @ [.26,.56,.18]
    # Only local high frequencies from the mineral surface are retained.
    relief=np.clip((grey-gaussian_filter(grey,5))*2.6,-.43,.45)
    sample=relief[np.clip(v*2,0,1085),np.clip(u*2,0,1979)]
    source_mask=np.clip((v-172)/36,0,1)*np.clip((u+3)/36,0,1)*np.clip((992-u)/36,0,1)*np.clip((548-v)/32,0,1)
    sample*=source_mask
    # Use the nearest two terraces to interpolate the continuous calcite saddle.
    dist=np.full(shape,1e4); next_dist=dist.copy()
    level=np.zeros(shape); next_level=level.copy(); floor=level.copy(); hydro=np.zeros(shape,dtype=np.uint8)
    for idx,(h,pts) in enumerate(pools,1):
        boundary=(curve(pts)-[left,top])/step
        mask=Image.new('1',(shape[1],shape[0]));ImageDraw.Draw(mask).polygon([tuple(x) for x in boundary],fill=1)
        inside=np.asarray(mask,dtype=bool)
        d=gaussian_filter((distance_transform_edt(~inside)-distance_transform_edt(inside))*step,.92)
        closer=d<dist
        next_level=np.where(closer,level,np.where(d<next_dist,h,next_level))
        next_dist=np.where(closer,dist,np.minimum(next_dist,d))
        level=np.where(closer,h,level);dist=np.minimum(dist,d)
        # Store the water level just beyond the shore; the raised ground clips it.
        hydro=np.where((d<=4.8)&closer,round(h*50),hydro)
    base=1.28+2.7*np.exp(-np.maximum(0,v-145)/117)+.75*(u-495)/990
    undulation=gaussian_filter(rng.normal(0,1,shape),7)*7
    bench=(next_level-level)*.5*(1-np.clip((next_dist-dist)/14,0,1))
    outer=level+.085+bench
    t=np.clip(np.maximum(dist,0)/(22+.12*np.maximum(0,v-160)),0,1);t=t*t*(3-2*t)
    outer=outer*(1-t)+(base+undulation*.15)*t
    rim=np.exp(-((dist-2)/2.9)**2)*(.068+.04*np.sin(u*.12+v*.09))
    inner=level-.12-.28*(1-np.exp(np.minimum(dist,0)/11))
    shore=np.clip((dist+3.8)/5.5,0,1);shore=shore*shore*(3-2*shore)
    height=inner*(1-shore)+outer*shore+rim+gaussian_filter(sample,1.1)*.019*np.clip((dist+2)/4,0,1)
    # A dry, fluted overhanging bank rises left of the glinting pools.
    left_wall=np.interp(u,[-200,0,130,250,355,440],[318,292,269,243,210,178])
    wall=np.clip((left_wall-v)/26,0,1)*np.clip((447-u)/75,0,1)*np.clip((v-138)/22,0,1)
    height+=wall*np.clip((u+360)/240,0,1)*(1.32+.19*np.sin(u*.023)+undulation*.19)
    packed=np.uint16(np.clip((height+4)*4000,0,65535))
    data=np.stack([packed>>8,packed&255,hydro],axis=-1)
    Image.fromarray(np.uint8(data)).save(out/'pamukkale-basins.png',optimize=True)
    # Higher resolution scalar for pore shadows and scalloped accretion lines.
    uv_mask=np.clip((np.arange(1086)[:,None]/2-170)/40,0,1)
    micro=np.uint8(127+np.clip(relief*uv_mask,-.5,.5)*238)
    Image.fromarray(micro[270:,:]).save(out/'pamukkale-calcite.webp',lossless=True,method=6)

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('photo',type=Path)
    parser.add_argument('--output',type=Path,default=Path('public/data/landmarks'))
    args=parser.parse_args();bake(args.photo,args.output)
