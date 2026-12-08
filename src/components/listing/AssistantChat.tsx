"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { sendAssistantMessage, requestVisit, type ChatMessage, type ChatResponse } from "@/app/actions/public";

const SUGGESTIONS = ["Quelle est la taxe foncière ?", "Le bien a-t-il un garage ?", "Quel est le DPE ?", "Je voudrais visiter"];
const fmt = (iso: string) => new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" }).format(new Date(iso));

export function AssistantChat({ propertyId, assistantName, welcome, initial }: { propertyId: string; assistantName: string; welcome: string; initial: ChatMessage[] }) {
  const [messages, setMessages] = useState<ChatMessage[]>(initial);
  const [quick, setQuick] = useState<string[]>(initial.length ? [] : SUGGESTIONS);
  const [slots, setSlots] = useState<ChatResponse["slots"]>();
  const [contact, setContact] = useState<ChatResponse["contact"]>();
  const [chosen, setChosen] = useState<string>();
  const [notice, setNotice] = useState<{ ok?: string; error?: string }>();
  const [text, setText] = useState("");
  const [pending, start] = useTransition();
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => { end.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [messages, slots, notice]);

  function send(value: string) {
    const v = value.trim();
    if (!v || pending) return;
    setText(""); setQuick([]); setSlots(undefined); setNotice(undefined);
    setMessages((m) => [...m, { id: `tmp-${Date.now()}`, author: "visitor", body: v }]);
    start(async () => {
      const res = await sendAssistantMessage(propertyId, v);
      if (res.error) { setNotice({ error: res.error }); return; }
      setMessages((m) => [...m, ...res.messages]);
      setQuick(res.quickReplies ?? []);
      setSlots(res.slots); setContact(res.contact); setChosen(undefined);
    });
  }

  function book(form: FormData) {
    if (!chosen) return;
    start(async () => {
      const res = await requestVisit({ propertyId, startsAt: chosen, name: String(form.get("name")), email: String(form.get("email")), phone: String(form.get("phone") ?? "") || undefined });
      setNotice(res);
      if (res.ok) { setSlots(undefined); setMessages((m) => [...m, { id: `ok-${Date.now()}`, author: "assistant", body: res.ok! }]); }
    });
  }

  return (
    <section aria-label={`Discuter avec ${assistantName}, assistant numérique du vendeur`} className="panel flex h-[600px] max-h-[80svh] flex-col overflow-hidden">
      <header className="flex items-center gap-3 border-b border-[var(--color-mineral-2)] px-5 py-4">
        <span className="grid h-10 w-10 place-items-center rounded-full bg-[var(--color-sauge)] font-[family-name:var(--font-display)] font-bold text-[var(--color-foret)]" aria-hidden>{assistantName[0]}</span>
        <div><p className="font-semibold leading-tight">{assistantName}</p><p className="text-xs text-[var(--color-ardoise)]">Assistant numérique du vendeur, disponible 24 h/24</p></div>
      </header>
      <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
        <p className="max-w-[88%] rounded-2xl rounded-bl-md bg-[var(--color-mineral-2)] px-4 py-2.5 text-[.93rem]">{welcome}</p>
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.author === "visitor" ? "justify-end" : "justify-start"}`}>
            <p className={`max-w-[88%] whitespace-pre-line rounded-2xl px-4 py-2.5 text-[.93rem] ${m.author === "visitor" ? "rounded-br-md bg-[var(--color-foret)] text-[var(--color-papier)]" : m.author === "seller" ? "rounded-bl-md bg-[var(--color-sauge-2)]" : "rounded-bl-md bg-[var(--color-mineral-2)]"}`}>{m.body}</p>
          </div>
        ))}
        {pending && <p className="w-16 rounded-2xl bg-[var(--color-mineral-2)] px-4 py-2.5 text-center tracking-widest" aria-label="L'assistant écrit">···</p>}
        {slots && slots.length > 0 && (
          <form action={book} className="grid gap-3 rounded-2xl border border-[var(--color-mineral)] bg-white p-4">
            <fieldset><legend className="mb-2 text-sm font-semibold">Choisissez un créneau</legend>
              <div className="flex flex-wrap gap-2">{slots.map((s) => (
                <button type="button" key={s.iso} onClick={() => setChosen(s.iso)} aria-pressed={chosen === s.iso} className={`btn btn-sm ${chosen === s.iso ? "btn-primary" : "btn-ghost"}`}>{fmt(s.iso)}</button>
              ))}</div>
            </fieldset>
            {chosen && <>
              <div className="grid gap-2 sm:grid-cols-2">
                <label className="field"><span className="!text-xs">Nom</span><input className="input !min-h-10" name="name" defaultValue={contact?.name} required /></label>
                <label className="field"><span className="!text-xs">E-mail</span><input className="input !min-h-10" type="email" name="email" defaultValue={contact?.email} required /></label>
                <label className="field sm:col-span-2"><span className="!text-xs">Téléphone (facultatif)</span><input className="input !min-h-10" name="phone" defaultValue={contact?.phone} /></label>
              </div>
              <button className="btn btn-primary btn-sm" disabled={pending}>Réserver le {fmt(chosen)}</button>
              <p className="text-xs text-[var(--color-ardoise)]">Vos coordonnées sont transmises au seul vendeur pour organiser la visite.</p>
            </>}
          </form>
        )}
        {notice?.error && <p role="alert" className="notice notice-error">{notice.error}</p>}
        <div ref={end} />
      </div>
      {quick.length > 0 && (
        <div className="flex gap-2 overflow-x-auto px-4 pb-2">{quick.map((q) => <button key={q} onClick={() => send(q)} className="btn btn-sm btn-ghost shrink-0">{q}</button>)}</div>
      )}
      <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="flex gap-2 border-t border-[var(--color-mineral-2)] p-3">
        <label htmlFor="chat-input" className="sr-only">Votre message</label>
        <input id="chat-input" className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Posez votre question" maxLength={1000} autoComplete="off" />
        <button className="btn btn-primary" disabled={pending || !text.trim()}>Envoyer</button>
      </form>
    </section>
  );
}
