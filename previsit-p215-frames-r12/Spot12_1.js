// Low-resolution word spotting for three UI labels. No text generation,
// transactions, identity recognition or prices. No templates in this repository.
// supply RGB frame objects from Pixels12.js locally, only pre-cleared UI labels.
function spot12(){
  const colors={
    pink:(r,g,b)=>r>190 && r-g>62 && b-g>42 && r-b>8,
    violet:(r,g,b)=>b>170 && b-r>12 && r>110 && b-g>62 && r-g>15,
    gold:(r,g,b)=>r>105&&g>92&&g-b>23&&r-b>28&&Math.abs(r-g)<65
  };
  function components({w,h,data},color){
    const mask=colors[color],z=new Uint8Array(w*h),q=new Int32Array(w*h);
    for(let i=0,j=0;i<z.length;i++,j+=3)z[i]=+mask(data[j],data[j+1],data[j+2]);
    const result=[];
    for(let i=0;i<z.length;i++)if(z[i]){
      let l=w,t=h,r=0,b=0,n=1,p=0;z[i]=0;q[0]=i;
      while(p<n){
        const u=q[p++],x=u%w,y=(u/w)|0;
        if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>b)b=y;
        for(let a=0;a<4;a++){if(a===0&&!x||a===1&&x===w-1)continue;
          const v=a===0?u-1:a===1?u+1:a===2?u-w:u+w;
          if(z[v]){q[n++]=v;z[v]=0}
        }
      }
      const W=r+1-l,H=b+1-t;
      if(W>=(color==="gold"?25:105)&&W/H>=1.55&&W/H<=10&&n>.29*W*H&&H>=7)result.push([l,t,W,H]);
    }
    return result;
  }
  function sample(f,X,Y,W,H,slope,mode){
    let v=[],sum=0,ss=0;
    for(let j=0;j<10;j++)for(let i=0;i<46;i++){
      let dx=((i+.5)/46-.5)*W,x=Math.round(X+dx),y=Math.round(Y+((j+.5)/10-.5)*H+slope*dx);
      if(x<0||y<0||x>=f.w||y>=f.h)return null;
      let p=3*(y*f.w+x),g=f.data[p+1],a=mode==="gold"?f.data[p]+g:g;
      v.push(a);sum+=a;ss+=a*a;
    }
    let mag=Math.sqrt(Math.max(0,ss-sum*sum/v.length));if(mag<100)return null;
    for(let i=0;i<v.length;i++)v[i]=(v[i]-sum/v.length)/mag;return v;
  }
  function train(f,{box:[x,y,w,h],color}){
    const all=components(f,color),c=all.find(([l,t,W,H])=>l<=x+w/2&&t<=y+h/2&&l+W>x+w/2&&t+H>y+h/2);
    if(!c)throw Error("Template not isolated: "+color);
    const [l,t,W,H]=c;
    return {color,width:W,offset:[(x+w/2-l)/W,(y+h/2-t)/H],size:[w,h],ref:sample(f,x+w/2,y+h/2,w,h,0,color)}
  }
  function recognize(f,u){
    let score=0;
    for(let [x,y,w,h] of components(f,u.color)){
      const scale=w/u.width;
      if(scale<.62||scale>1.4)continue;
      // Finger occlusion changes the bounds. Search text near both measured
      // and estimated centres. Avoid relying on a single thresholded height.
      const tiny=u.color==="gold";
      let X=x+w*(tiny?u.offset[0]:.5),Y=y+h*(tiny?u.offset[1]:.5);
      let sizes=tiny?[.94,1,1.06]:[.74,.78,.82,.86,.90,.94,.97,1,1.03,1.06,1.1,1.14,1.18];
      let xs=tiny?[-4,-2,0,2,4]:[-6,-5,-4,-3,-2,-1,0,1,2,3,4,5,6];
      let ys=tiny?xs:Array.from({length:29},(_,i)=>i-10);
      for(let s of sizes)for(let dx of xs)for(let dy of ys)for(let a of [-.08,-.04,0,.04,.08]){
        let v=sample(f,X+dx,Y+dy,u.size[0]*scale*s,u.size[1]*scale*s,a,u.color);
        if(!v)continue;
        let q=0;for(let i=0;i<v.length;i++)q+=v[i]*u.ref[i];
        score=Math.max(score,q);
      }
    }
    return Math.round(score*1000)/1000;
  }
  return {train,recognize,components};
}
if(typeof module!=="undefined")module.exports=spot12;
