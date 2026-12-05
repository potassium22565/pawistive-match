const encoder=new TextEncoder();
const decoder=new TextDecoder();
const crcTable=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
function crc32(bytes){let c=0xffffffff;for(const b of bytes)c=crcTable[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;}
function u16(n){return [n&255,(n>>>8)&255];}
function u32(n){return [n&255,(n>>>8)&255,(n>>>16)&255,(n>>>24)&255];}
function join(parts){const size=parts.reduce((n,p)=>n+p.length,0),out=new Uint8Array(size);let at=0;for(const p of parts){out.set(p,at);at+=p.length;}return out;}
export function makeZip(entries){
 const local=[],central=[];let offset=0;
 for(const entry of entries){const name=encoder.encode(entry.name),data=entry.data instanceof Uint8Array?entry.data:encoder.encode(entry.data),crc=crc32(data);
  const header=new Uint8Array([...u32(0x04034b50),...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(33),...u32(crc),...u32(data.length),...u32(data.length),...u16(name.length),...u16(0)]);
  local.push(header,name,data);
  const dir=new Uint8Array([...u32(0x02014b50),...u16(20),...u16(20),...u16(0x0800),...u16(0),...u16(0),...u16(33),...u32(crc),...u32(data.length),...u32(data.length),...u16(name.length),...u16(0),...u16(0),...u16(0),...u32(0),...u32(offset)]);
  central.push(dir,name);offset+=header.length+name.length+data.length;
 }
 const centralBytes=join(central),localBytes=join(local),end=new Uint8Array([...u32(0x06054b50),...u16(0),...u16(0),...u16(entries.length),...u16(entries.length),...u32(centralBytes.length),...u32(localBytes.length),...u16(0)]);
 return new Blob([localBytes,centralBytes,end],{type:"application/zip"});
}
export async function readStoredZip(file){
 const bytes=new Uint8Array(await file.arrayBuffer()),view=new DataView(bytes.buffer),files={};let at=0;
 while(at+4<=bytes.length&&view.getUint32(at,true)===0x04034b50){
  const method=view.getUint16(at+8,true),size=view.getUint32(at+18,true),nameLen=view.getUint16(at+26,true),extraLen=view.getUint16(at+28,true);
  if(method!==0)throw Error("This ZIP uses compression not supported by this importer. Re-export it from the Pawistive staff dashboard.");
  const name=decoder.decode(bytes.slice(at+30,at+30+nameLen)),start=at+30+nameLen+extraLen,end=start+size;
  if(end>bytes.length)throw Error("The ZIP archive is incomplete.");
  files[name]=bytes.slice(start,end);at=end;
 }
 if(!Object.keys(files).length)throw Error("No readable files found in this ZIP archive.");
 return files;
}
export function bytesToDataUrl(bytes,mime){let binary="";for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode(...bytes.subarray(i,i+0x8000));return `data:${mime};base64,${btoa(binary)}`;}
export function dataUrlToBytes(url){const [head,body]=url.split(",");const mime=(head.match(/^data:([^;]+)/)||[])[1]||"application/octet-stream";const binary=atob(body);const bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);return {bytes,mime};}
