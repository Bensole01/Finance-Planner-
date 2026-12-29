import { useState } from 'react';
import { Modal } from '../ui/Modal';
import { compressReceiptImage } from '../../lib/imageCompressor';

export function ReceiptImportPanel({open,onClose,onReview}:{open:boolean;onClose:()=>void;onReview?:()=>void}){
 const [warning,setWarning]=useState('');
 const choose=async(file:Blob)=>{
  setWarning('Compressing locally...');
  if(file.type.startsWith('image/')){const blob=await compressReceiptImage(file);setWarning(`Prepared ${Math.round(blob.size/1024)} KB local image`);}
  if(file.type==='application/pdf'){
   const {extractPdfText}=await import('../../lib/pdfTextExtractor');
   setWarning(`PDF parsed locally: ${await extractPdfText(file)}`.slice(0,180));
  }
 };
 const startOcr=async(file:Blob)=>{
  const connection=(navigator as Navigator & {connection?:{effectiveType?:string}}).connection;
  if(connection?.effectiveType?.includes('2g')){setWarning('OCR assets are large. Connect to Wi-Fi or proceed on cellular.');return;}
  const {recognizeReceiptImage}=await import('../../lib/receiptOcr');
  setWarning(await recognizeReceiptImage(file));
 };
 return <Modal open={open} title="Receipt / statement import" onClose={onClose}>
  <input type="file" accept="image/*,.pdf,.csv,text/csv" onChange={e=>e.target.files?.[0]&&choose(e.target.files[0])}/>
  {warning&&<p role="status" aria-live="polite">{warning}</p>}
  <button className="button" onClick={async()=>{const input=document.querySelector<HTMLInputElement>('input[type=file]');const file=input?.files?.[0];if(file&&file.type.startsWith('image/'))await startOcr(file)}}>Use local OCR</button>
  <button className="button" onClick={()=>{onClose();onReview?.()}}>Continue to review</button>
 </Modal>
}
