import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Bot, LoaderCircle, Send, Sparkles, UserRound } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { getLagosNow } from '../../lib/dateUtils';
import { buildOfflineChatReply, createPlannerChatContext, formatPlannerChatContext } from '../../lib/chatAssistant';
import { requestOpenRouterChat, type OpenRouterChatMessage } from '../../lib/openRouterClient';
import { useFinanceStore } from '../../store/useFinanceStore';

interface ChatLine extends OpenRouterChatMessage {
  id: string;
  offline?: boolean;
}

const welcome: ChatLine = {
  id: 'welcome',
  role: 'assistant',
  content: 'Hi! I can help you understand your planner, think through budgets and goals, or draft setup ideas. I can explain and suggest, but I never change financial records or activate a plan.'
};

export function ChatDrawer({open,onClose}:{open:boolean;onClose:()=>void}){
 const store=useFinanceStore();
 const [draft,setDraft]=useState('');
 const [messages,setMessages]=useState<ChatLine[]>([welcome]);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const endRef=useRef<HTMLDivElement>(null);
 const hasLocalKey=typeof localStorage!=='undefined'&&!!localStorage.getItem('openRouterApiKey');
 useEffect(()=>{endRef.current?.scrollIntoView({behavior:'smooth',block:'end'})},[messages,busy]);

 const send=async(event?:FormEvent<HTMLFormElement>,suggestion?:string)=>{
  event?.preventDefault();
  const text=(suggestion??draft).trim();
  if(!text||busy)return;
  const context=createPlannerChatContext({
   month:getLagosNow().currentMonth,
   accounts:store.accounts,
   transactions:store.transactions,
   budgets:store.budgetCategories,
   bills:store.bills,
   goals:store.goals,
   debts:store.debts
  });
  const userMessage:ChatLine={id:crypto.randomUUID(),role:'user',content:text};
  const history=[...messages,userMessage];
  setMessages(history);
  setDraft('');
  setError('');
  if(!hasLocalKey){
   setMessages([...history,{id:crypto.randomUUID(),role:'assistant',content:buildOfflineChatReply(text,context),offline:true}]);
   return;
  }
  setBusy(true);
  try{
   const reply=await requestOpenRouterChat(history.map(({role,content})=>({role,content})),formatPlannerChatContext(context),store.settings.selectedModel);
   setMessages([...history,{id:crypto.randomUUID(),role:'assistant',content:reply}]);
  }catch(cause){
   setError(cause instanceof Error?cause.message:'The assistant could not reply. Please try again.');
  }finally{
   setBusy(false);
  }
 };

 return <Modal open={open} title="Planner chat" onClose={onClose}>
  <section className="chat-window" aria-label="Planner conversation">
   <div className="chat-privacy"><Sparkles size={16}/><span>{hasLocalKey?'OpenRouter is optional. Your key is read from this browser only.':'Offline helper is ready. A saved browser key enables OpenRouter chat.'} Your finance records are never changed by chat.</span></div>
   <div className="chat-messages" aria-live="polite" aria-relevant="additions text">
    {messages.map(line=><article className={`chat-line ${line.role}`} key={line.id}><span className="chat-avatar">{line.role==='assistant'?<Bot size={17}/>:<UserRound size={16}/>}</span><div className="chat-bubble"><p>{line.content}</p>{line.offline&&<small>Offline · based on saved planner totals</small>}</div></article>)}
    {busy&&<article className="chat-line assistant"><span className="chat-avatar"><Bot size={17}/></span><div className="chat-bubble chat-thinking"><LoaderCircle size={16}/> Thinking…</div></article>}
    <div ref={endRef}/>
   </div>
   {error&&<p className="chat-error" role="alert">{error}</p>}
   {!messages.some(line=>line.role==='user')&&<div className="chat-suggestions" aria-label="Suggested questions">{['Help me set up my planner','How are my budgets doing?','Help me think through a savings goal'].map(item=><button type="button" className="suggestion-chip" key={item} onClick={()=>void send(undefined,item)}>{item}</button>)}</div>}
   <form className="chat-compose" onSubmit={event=>void send(event)}>
    <label className="sr-only" htmlFor="planner-chat-message">Message your planner assistant</label>
    <textarea id="planner-chat-message" rows={2} value={draft} onChange={event=>setDraft(event.target.value)} onKeyDown={event=>{if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();void send()}}} placeholder="Ask about your plan, or talk through a draft…" disabled={busy}/>
    <button className="button primary chat-send" type="submit" disabled={!draft.trim()||busy} aria-label="Send message"><Send size={18}/></button>
   </form>
   <p className="chat-disclaimer">Don’t include passwords or account numbers. Replies are guidance, not financial advice.</p>
  </section>
 </Modal>
}
