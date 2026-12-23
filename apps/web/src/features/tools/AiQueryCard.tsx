import { useState, type FormEvent } from "react";
import { askInventoryQuestion } from "../../api/ai-api";
import { Button } from "../../components/Button";
import { Field } from "../../components/Field";
import { StatusBanner } from "../../components/StatusBanner";
import { useStatus } from "../../hooks/use-status";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
};

type AiQueryCardProps = {
  token: string;
};

export function AiQueryCard({ token }: AiQueryCardProps) {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const { error, isBusy, run } = useStatus();

  function handleAsk(event: FormEvent) {
    event.preventDefault();
    const trimmedQuestion = question.trim();
    if (!trimmedQuestion) {
      return;
    }

    setMessages((current) => [
      ...current,
      { id: crypto.randomUUID(), role: "user", text: trimmedQuestion },
    ]);
    setQuestion("");

    void run(async () => {
      const result = await askInventoryQuestion(token, trimmedQuestion);
      setMessages((current) => [
        ...current,
        { id: crypto.randomUUID(), role: "assistant", text: result.answer },
      ]);
    });
  }

  return (
    <section className="chat-shell stack">
      <div>
        <h2>Inventory chat</h2>
        <p className="muted">
          Ask about packages and open findings. Answers stay grounded in this account's inventory.
        </p>
      </div>
      <div className="chat-thread" aria-live="polite">
        {messages.length === 0 ? (
          <p className="muted">Ask a question to start the conversation.</p>
        ) : null}
        {messages.map((message) => (
          <p
            key={message.id}
            className={
              message.role === "user"
                ? "chat-bubble chat-bubble-user"
                : "chat-bubble chat-bubble-assistant"
            }
          >
            {message.text}
          </p>
        ))}
      </div>
      <form className="auth-form" onSubmit={handleAsk}>
        <Field label="Message">
          <textarea
            rows={3}
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="Which packages have open findings?"
            required
          />
        </Field>
        <Button type="submit" isBusy={isBusy} busyLabel="Asking…">
          Send
        </Button>
        <StatusBanner message={error} tone="error" />
      </form>
    </section>
  );
}
