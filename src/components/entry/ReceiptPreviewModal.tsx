import { Modal } from '../ui/Modal';
export function ReceiptPreviewModal({open,onClose,imageUrl}:{open:boolean;onClose:()=>void;imageUrl?:string}){return <Modal open={open} title="Receipt preview" onClose={onClose}>{imageUrl?<img src={imageUrl} alt="Receipt preview" style={{maxWidth:'100%'}}/>:<p>No image available</p>}</Modal>}
