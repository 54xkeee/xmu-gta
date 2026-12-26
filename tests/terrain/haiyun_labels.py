"""Optional studio-only text atlas; provide a local Chinese font path."""
from math import sin
from pathlib import Path
import sys
from PIL import Image, ImageDraw, ImageFont

labels=[f'海韵 {i+1} 号楼' for i in range(16)]+[
    '海韵教学楼','海韵实验楼','行政科研楼','海韵图书馆','法学院','艺术学院']
image=Image.new('RGB',(1024,1024),'#f0f0e6')
canvas=ImageDraw.Draw(image)
font=ImageFont.truetype(sys.argv[1],51)
for i,name in enumerate(labels):
    x,y=i%2*512,(i//2)*1024/12
    canvas.text((x+302,y+43),name,font=font,anchor='mm',fill='#104a7b')
    for j,color in enumerate(['#2c6d9f','#3499b1','#094473']):
        canvas.line([(x+k,y+29+j*14+8*sin(k/21)) for k in range(9,143)],fill=color,width=5)
image.save(Path(__file__).resolve().parents[2]/'.work/haiyun-labels.png')
