export async function recognizeReceiptImage(file:Blob):Promise<string> {
  const {createWorker}=await import('tesseract.js');
  const worker=await createWorker('eng');
  const {data}=await worker.recognize(await createImageBitmap(file));
  await worker.terminate();
  return data.text;
}
