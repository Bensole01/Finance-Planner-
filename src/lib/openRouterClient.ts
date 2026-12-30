import { piiScrubber } from './piiScrubber';
export type OpenRouterRequestKind='quick_entry'|'tool'|'receipt'|'plan'|'chat';
const MODEL_ROUTING:Record<OpenRouterRequestKind,string[]>={
  quick_entry:['liquid/lfm-3-1.7b:free','nvidia/nemotron-3.5-lightning:free'],
  tool:['scaledown/toolcall:free'],receipt:['google/gemma-4-26b-a4b-it:free','nvidia/nemotron-3.5-super-vl:free'],
  plan:['z-ai/glm-5.3:free','nvidia/nemotron-3-ultra-550b-a55b:free','openrouter/free'],
  chat:['openrouter/free']
};
export async function requestOpenRouter(kind:OpenRouterRequestKind,prompt:string,override?:string){
 const key=localStorage.getItem('openRouterApiKey');if(!key)throw new Error('OpenRouter API key is not configured');
 const content=piiScrubber(prompt);const models=override?[override,...MODEL_ROUTING[kind]]:MODEL_ROUTING[kind];
 for(const model of models){const response=await fetch('https://openrouter.ai/api/v1/chat/completions',{method:'POST',headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json'},body:JSON.stringify({model,messages:[{role:'system',content:'Return valid JSON only. Never calculate or mutate balances.'},{role:'user',content}]})});if(response.ok)return response.json();if(response.status===402||response.status===429)return response.json().then(j=>{throw new Error(j.error?.message??'OpenRouter rate limit or billing block')})}
 throw new Error('No compatible OpenRouter model was available');
}

export interface OpenRouterChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface OpenRouterChatResponse {
  choices?: { message?: { content?: unknown } }[];
  error?: { message?: string };
}

export async function requestOpenRouterChat(
  messages: OpenRouterChatMessage[],
  plannerContext: string,
  override?: string
): Promise<string> {
  const key = localStorage.getItem('openRouterApiKey');
  if (!key) throw new Error('OpenRouter API key is not configured on this device.');

  const routedMessages = messages.slice(-12).map(message => ({
    role: message.role,
    content: piiScrubber(message.content)
  }));
  const models = override ? [override, ...MODEL_ROUTING.chat] : MODEL_ROUTING.chat;
  for (const model of [...new Set(models)]) {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: 'system',
            content: `You are a helpful assistant for a local-first personal finance planner in Nigeria. Answer conversationally using only the user's messages and the planner snapshot. Do not invent missing facts, calculate financial recommendations, execute actions, or claim to change any records. You may explain recorded totals and draft suggestions for the user to review and enter themselves. Never request passwords, account numbers, API keys, or personal identifiers. The planner is the source of truth for all financial calculations.`
          },
          { role: 'system', content: piiScrubber(plannerContext) },
          ...routedMessages
        ]
      })
    });
    const payload = await response.json() as OpenRouterChatResponse;
    if (response.ok) {
      const answer = payload.choices?.[0]?.message?.content;
      if (typeof answer === 'string' && answer.trim()) return answer.trim();
      throw new Error('OpenRouter returned an empty reply. Please try again.');
    }
    if (response.status === 402 || response.status === 429) {
      throw new Error(payload.error?.message ?? 'OpenRouter rate limit or billing block.');
    }
  }
  throw new Error('No compatible OpenRouter chat model was available.');
}
