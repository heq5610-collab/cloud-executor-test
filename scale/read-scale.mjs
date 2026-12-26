// Library text reader for public-multivolume-v2. No source-file fallback.
// Inject a Library read adapter (id, start_line), private checkpoint store,
// SHA-256(bytes) returning lowercase hex and a strict Base64 decoder.
// Supply the pin from the independently recorded scale/pins.json revision.
// Keep checkpoints private. Return bytes only after full verification.
// An interrupted call can resume by passing the last saved state.
export async function readScale({id, pin, read, save, state, sha, decode, pauseAfter=Infinity}) {
  if (!state) state={id, next:1, pages:[], chunks:[]};
  if(state.id!==id) throw Error('identity');
  for (let i=0;state.next!==null;i++) {
    if (i===pauseAfter) return {paused:true};
    const page=await read(id,state.next);
    if (!page || page.library_file_id!==id || !page.file_id ||
        (state.file && state.file!==page.file_id)) throw Error('version');
    if(page.total_lines!==pin.lines || page.size_bytes!==pin.file_bytes) throw Error('metadata');
    const {start_line:start,end_line:end}=page;
    if(start!==state.next || !(end>=start && end<=pin.lines) ||
       page.has_more!==(end<pin.lines) ||
       (page.has_more && page.next_start_line!==end+1)) throw Error('cursor');
    const rows=page.content.join('\n').split('\n');
    if(rows.length!==end-start+1) throw Error('incomplete page');
    state.file=page.file_id;
    state.pages.push([start,end]);
    state.chunks.push(rows.join('\n'));
    state.next=page.has_more?page.next_start_line:null;
    await save(state);
  }
  const obj=JSON.parse(state.chunks.join('\n'));
  if(obj.schema!=='public-multivolume-v2'||obj.count!==pin.count||
     obj.size!==pin.bytes||obj.parts.length!==pin.count) throw Error('schema');
  const bytes=[], hashes=[];
  for(const [index,part] of obj.parts.entries()) {
    if(part.index!==index || !Array.isArray(part.data) || part.data.length!==2) throw Error('index');
    const b=decode(part.data.join(''));
    const h=sha(b);
    if(b.length!==1024 || h!==part.sha256) throw Error('part '+index);
    hashes.push(h);
    bytes.push(...b);
  }
  if(bytes.length!==pin.bytes || sha(bytes)!==pin.sha256 || obj.sha256!==pin.sha256) throw Error('aggregate');
  return {bytes,hashes,pages:state.pages};
}
