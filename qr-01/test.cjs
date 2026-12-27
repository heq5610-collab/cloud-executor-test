// Node.js, local files only. The fixture was generated independently of the decoder.
const fs = require("node:fs"), assert = require("node:assert/strict");
const html=fs.readFileSync(__dirname+"/offline.html","utf8");
const code=html.slice(html.indexOf("function qrV4("),html.indexOf("const pick="));
const {qrV4,scanV4,digest,compareHost}=new Function(code+";return {qrV4,scanV4,digest,compareHost}")();
const g="1fcdcf27f 105c94e41 175e7ac5d 174471c5d 174a59a5d 104c8b141 1fd55557f 000189200 0ec16e906 1a3f07a6d 1f71b83bb 0bb5251ea 13cc46bea 08206c742 18db78278 14828feec 116da78dc 1391f8fdb 1d56e9436 05b13ead2 0b46bf1ad 19ab1c1a9 06d8b8fe3 0b34e242b 165c745f3 00104e31a 1fc932752 105faef1f 1745253f5 17562b82c 175bfa4e8 105b7a6b9 1fcecdbdc".split(" ").map(x=>[...parseInt(x,16).toString(2).padStart(33,"0")].map(Number));
assert.equal(digest("abc"),"ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
assert.equal(compareHost("example.org"),"与页面注册域不同");
const expected={host:"example.org",level:"Q",mask:3,corrections:0};
assert.deepEqual(qrV4(g),expected);
function render(grid,w,h,left,top,s){
  const gray=new Uint8Array(w*h).fill(251);
  for(let j=0;j<33*s;j++)for(let i=0;i<33*s;i++)
    gray[(j+top)*w+left+i]=grid[Math.floor(j/s)][Math.floor(i/s)]?5:247;
  return scanV4(w,h,gray);
}
assert.deepEqual(render(g,1170,2532,358,1249,13.78),expected);
assert.deepEqual(render(g,354,354,50,50,7.5),expected);
g[32][32]^=1;g[32][29]^=1;g[22][14]^=1;
assert.deepEqual(qrV4(g),{...expected,corrections:3});
assert.throws(()=>qrV4(g.slice(0,31)));
assert.throws(()=>scanV4(400,400,new Uint8Array(160000)));
assert.throws(()=>qrV4(g.map((r,i)=>r.map((x,j)=>x^+(i>9 && (j+i)%3===0)))));
console.log("PASS synthetic fixture only")
