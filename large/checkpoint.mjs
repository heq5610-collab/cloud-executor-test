// For public-scale-3 synthetic samples only. Wrap read() to enforce the
// same Library identity and backing version on every page. Keep all
// Library IDs, temporary links, and credentials out of public receipts.
// Use a locally derived opaque version fingerprint, never a signed URL.
// Only commit a full block after both the 512 part digests and the
// pinned block digest match. Fetch cached blocks only from prior verified
// Library returns. No fallback to sender material or preflight data.
export async function readBlock({pin,block,read,sha,decode}) {
  if(!Number.isInteger(block)||block<0||block>=pin.block_sha256.length) throw Error('block');
  let start=block*1536+2, end=start+1535;
  const first=block===0, last=block+1===pin.block_sha256.length;
  if(first) start--;
  if(last) end++;
  let rows=[], pages=[];
  while(start<=end){
    const page=await read(start,Math.min(768,end-start+1));
    const stop=page.end_line;
    if(page.total_lines!==pin.lines||page.size_bytes!==pin.file_bytes||
       page.start_line!==start||!(stop>=start && stop<=end)||
       page.has_more!==(stop<pin.lines)||
       (page.has_more&&page.next_start_line!==stop+1))throw Error('cursor');
    let lines=page.content.join('\n').split('\n');
    if(lines.length!==stop-start+1)throw Error('page');
    rows.push(...lines);
    pages.push([start,stop]);
    start=stop+1;
  }
  if(first){
    const head=JSON.parse(rows.shift()+']}');
    for(const k of ['schema','count','size','sha256'])if(head[k]!==pin[k])throw Error('header');
  }
  if(last&&rows.pop()!==']}')throw Error('footer');
  if(rows.length!==1536)throw Error('size');
  const out=[],hashes=[];
  for(let j=0;j<512;j++){
    const index=512*block+j;
    let line=rows.slice(3*j,3*j+3).join('');
    if(index+1<pin.count){
      if(!line.endsWith(','))throw Error('separator');
      line=line.slice(0,-1);
    }
    const rec=JSON.parse(line);
    if(rec.length!==4||rec[0]!==index||rec[2].length!==684||rec[3].length!==684)throw Error('index');
    const b=decode(rec[2]+rec[3]);
    if(b.length!==1024||sha(b)!==rec[1])throw Error('part '+index);
    out.push(...b);hashes.push(rec[1]);
  }
  if(sha(out)!==pin.block_sha256[block])throw Error('block digest');
  return {out,hashes,pages,nextLine:last?null:end+1};
}

export async function resumeChecked({pin,version,checkpoints,fetchReturned,sha}){
  if(!version||checkpoints.length>pin.block_sha256.length)throw Error('checkpoint format');
  for(const [block,c] of checkpoints.entries()){
    const nextLine=block+1===pin.block_sha256.length?null:2+(block+1)*1536;
    if(c.version!==version||c.block!==block||c.nextLine!==nextLine||
       c.aggregate!==pin.sha256||c.sha256!==pin.block_sha256[block])throw Error('checkpoint mismatch');
    const b=await fetchReturned(block);
    if(b.length!==524288||sha(b)!==c.sha256)throw Error('cached block mismatch');
  }
  return checkpoints.length;
}
