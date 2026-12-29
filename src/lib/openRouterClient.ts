import { piiScrubber } from './piiScrubber';
export type OpenRouterRequestKind='quick_entry'|'tool'|'receipt'|'plan';
const MODEL_ROUTING:Record<OpenRouterRequestKind,string[]>={
  quick_entry:['liquid/lfm-3-1.7b:free','nvidia/nemotron-3.5-lightning:free'],
  tool:['scaledown/toolcall:free'],receipt:['google/gemma-4-26b-a4b-it:free','nvidia/nemotron-3.5-super-vl:free'],
  plan:['z-ai/glm-5.3:free','nvidia/nemotron-3-ultra-550b-a55b:free','openrouter/free']
};
export async function requestOpenRouter(kind:OpenRouterRequestKind,prompt:string,override?:string){
 const key=localStorage.getItem('openRouterApiKey');if(!key)throw new Error('OpenRouter API key is not configured');
 const content=piiScrubber(prompt);const models=override?[override,...MODEL_ROUTING[kind]]:MODEL_ROUTING[kind];
 for(const model of models){const response=await fetch('https://openrouter.ai/api/v1/chat/completions',{method:'POST',headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json'},body:JSON.stringify({model,messages:[{role:'system',content:'Return valid JSON only. Never calculate or mutate balances.'},{role:'user',content}]})});if(response.ok)return response.json();if(response.status===402||response.status===429)return response.json().then(j=>{throw new Error(j.error?.message??'OpenRouter rate limit or billing block')})}
 throw new Error('No compatible OpenRouter model was available');
}
