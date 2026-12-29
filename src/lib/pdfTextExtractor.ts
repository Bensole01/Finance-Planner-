export async function extractPdfText(file:Blob):Promise<string> {
  const pdfjs=await import('pdfjs-dist');
  const buffer=await file.arrayBuffer();
  const pdf=await pdfjs.getDocument({data:buffer}).promise;
  const pages:string[]=[];
  for(let i=1;i<=pdf.numPages;i++){const page=await pdf.getPage(i);const content=await page.getTextContent();pages.push(content.items.map(item=>'str' in item?item.str:'').join(' '));}
  return pages.join('\n');
}
