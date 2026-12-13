const c=document.getElementById('c'),x=c.getContext('2d'),W=140,H=140;let a=new Uint8Array(W),b=new Uint8Array(W);a[W>>1]=1;
x.fillStyle='#000';x.fillRect(0,0,420,420);
for(let y=0;y<H;y++){for(let i=0;i<W;i++)if(a[i]){x.fillStyle=i===W>>1?'#ff6600':'#e8e000';x.fillRect(i*3,y*3,3,3);}
for(let i=0;i<W;i++){const l=i?a[i-1]:0,m=a[i],r=i<W-1?a[i+1]:0;b[i]=(30>>((l<<2)|(m<<1)|r))&1;}[a,b]=[b,a];}