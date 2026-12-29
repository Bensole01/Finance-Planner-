export function piiScrubber(text:string):string {
  return text
    .replace(/\b\d{10,18}\b/g,'[ACCOUNT]')
    .replace(/\b(?:\+?234|0)\d{8,13}\b/g,'[PHONE]')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,'[EMAIL]')
    .replace(/\b(?:ref(?:erence)?|txn|trf)[.: ]*[A-Z0-9-]+\b/gi,'[REFERENCE]');
}
