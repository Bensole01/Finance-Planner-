export interface CsvColumnMap { date:string; amount:string; description:string; reference?:string }
export function parseCsvRows(csv:string) {
  const lines=csv.trim().split(/\r?\n/).filter(Boolean);
  if(!lines.length)return [];
  const headers=splitCsvLine(lines[0]).map(h=>h.trim());
  return lines.slice(1).map(line=>{
    const values=splitCsvLine(line);
    return Object.fromEntries(headers.map((h,i)=>[h,values[i]?.trim()??'']));
  });
}
export function splitCsvLine(line:string) {
  const values:string[]=[];let value='',quoted=false;
  for(let i=0;i<line.length;i++){
    const ch=line[i];
    if(ch==='\"'){if(quoted&&line[i+1]==='\"'){value+='\"';i++;}else quoted=!quoted;}
    else if(ch===','&&!quoted){values.push(value);value='';}else value+=ch;
  }
  values.push(value);return values;
}
export function mapCsvRow(row:Record<string,string>, map:CsvColumnMap) {
  const raw=row[map.amount]?.replace(/,/g,'')??'0';
  const amount=Math.abs(Number(raw));
  return {date:row[map.date]??null,amount:Number.isFinite(amount)?amount:null,description:row[map.description]??'',referenceId:map.reference?row[map.reference]:undefined};
}
