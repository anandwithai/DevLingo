function art(){
let c=document.querySelector('canvas').getContext('2d'),ink='#153d39'
function r(x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h)}
function cloud(x,y){for(let [a,b,w,h] of [[0,0,31,3],[5,-3,21,4],[11,-6,10,4]])r(x+a,y+b,w,h,'#ffffffcf')}
for(let i=-12;i<=12;i++){let w=Math.round(Math.sqrt(150-i*i));r(137-w,24+i,2*w,1,'#ffcf68')}
cloud(16,30);cloud(142,35);cloud(83,15)
for(let x=0;x<180;x+=2){for(let [y,col] of [[48+10*Math.sin(x/15)+5*Math.cos(x/7),'#afe6ce'],[60+11*Math.cos(x/16),'#79cdb1'],[78+5*Math.sin(x/19),'#42ac91'],[91+2*Math.sin(x/8),'#197961']]){let a=Math.round(y+(x<44?(44-x)*1.7:0));r(x,a,2,110,col)}}
function tree(x,y,h,f){r(x-1,y-h,3,h,f);for(let i=0;i<3;i++)for(let j=0;j<8;j++){let w=Math.round(j*h/47)+i;r(x-w,y-h+Math.round((i*6+j)*h/22),w*2+1,2,f)}}
for(let x of [36,49,153,171,179])tree(x,92,x===171?49:29,'#268970')
for(let x of [27,58,165,176])tree(x,103,x===176?44:22,'#115b4e')
r(46,99,113,5,ink);r(49,96,108,4,'#ffd08a');r(52,100,102,4,'#bc774a');r(50,104,106,6,ink)
function box(x,y,w,h,f){r(x+2,y,w-4,h,ink);r(x,y+2,w,h-4,ink);r(x+2,y+2,w-4,h-4,f)}
box(67,35,61,51,'#ffedb9');r(70,37,55,2,'white');r(124,40,2,42,'#dfa667');box(73,41,49,36,'#205754');r(76,44,43,2,'#316b63')
for(let x of [85,106]){r(x,54,4,7,'#a1ffcc');r(x-3,63,6,2,'#ff9f82')}
r(94,63,2,2,'#a1ffcc');r(96,65,5,2,'#a1ffcc');r(101,63,2,2,'#a1ffcc')
r(111,80,8,2,ink);box(61,86,73,10,'#ffc578');r(65,88,65,2,'#fff0bb');r(89,91,16,2,ink)
box(150,79,11,12,'#77b899');box(136,76,19,20,'#fff1c8');r(138,78,15,3,'#905437');r(139,82,3,10,'white')
for(let i=0;i<12;i++)r(145+Math.round(2*Math.sin(i/2)),61+i,2,1,'white')
box(45,82,13,14,'#ff9764');for(let [x,y] of [[45,74],[50,69],[55,73]]){box(x-2,y,6,82-y,'#78d66f')}
for(let [x,y] of [[59,25],[135,49],[39,53],[107,26]]){r(x-2,y,5,1,'#fff');r(x,y-2,1,5,'#fff')}
}
