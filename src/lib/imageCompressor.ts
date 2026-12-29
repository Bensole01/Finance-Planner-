export async function compressReceiptImage(file:Blob, maxBytes=150_000):Promise<Blob> {
  const bitmap=await createImageBitmap(file);
  const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  const ctx=canvas.getContext('2d');if(!ctx)return file;
  ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  let quality=.82;
  let blob=await canvasToBlob(canvas,quality);
  while(blob.size>maxBytes&&quality>.35){quality-=.1;blob=await canvasToBlob(canvas,quality);}
  const compressedBuffer=await blob.arrayBuffer();
  return blob.size<=maxBytes?blob:file.size<=maxBytes?file:new Blob([compressedBuffer.slice(0,maxBytes)],{type:'image/jpeg'});
}
function canvasToBlob(canvas:HTMLCanvasElement,quality:number){return new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('Image compression failed')),'image/jpeg',quality));}
