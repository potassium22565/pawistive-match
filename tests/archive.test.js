import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeZip,readStoredZip,dataUrlToBytes,bytesToDataUrl} from '../js/archive.js';
test('publishing ZIP round-trips text and image assets',async()=>{const zip=makeZip([{name:'data/dogs.json',data:'[]'},{name:'images/maple-1.png',data:new Uint8Array([0,1,2,255])}]);const files=await readStoredZip(zip);assert.equal(new TextDecoder().decode(files['data/dogs.json']),'[]');assert.deepEqual([...files['images/maple-1.png']],[0,1,2,255]);});
test('image data URLs round-trip binary bytes',()=>{const original=new Uint8Array([0,17,128,255]);const url=bytesToDataUrl(original,'image/png');const result=dataUrlToBytes(url);assert.equal(result.mime,'image/png');assert.deepEqual([...result.bytes],[...original]);});
