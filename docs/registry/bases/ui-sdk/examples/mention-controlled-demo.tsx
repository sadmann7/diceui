"use client";

import * as React from "react";

import { Button } from "@/registry/bases/ui-sdk/ui/button";
import {
  Mention,
  MentionContent,
  MentionInput,
  MentionItem,
} from "@/registry/bases/ui-sdk/ui/mention";
import { Textarea } from "@/registry/bases/ui-sdk/ui/textarea";

const users = [
  {
    id: "1",
    name: "Olivia Martin",
    email: "olivia@email.com",
  },
  {
    id: "2",
    name: "Isabella Nguyen",
    email: "isabella@email.com",
  },
  {
    id: "3",
    name: "Emma Wilson",
    email: "emma@email.com",
  },
  {
    id: "4",
    name: "Jackson Lee",
    email: "jackson@email.com",
  },
  {
    id: "5",
    name: "William Kim",
    email: "will@email.com",
  },
];

interface Message {
  id: string;
  content: string;
  mentions: string[];
}

export default function MentionControlledDemo() {
  const [value, setValue] = React.useState<string[]>([]);
  const [inputValue, setInputValue] = React.useState("");
  const [messages, setMessages] = React.useState<Message[]>([]);
  const inputRef = React.useRef<HTMLTextAreaElement>(null);

  function onSend() {
    if (!inputValue.trim()) return;

    setMessages((prev) => [
      ...prev,
      { id: crypto.randomUUID(), content: inputValue, mentions: value },
    ]);
    setInputValue("");
    setValue([]);
    inputRef.current?.focus();
  }

  return (
    <div className="flex w-full max-w-[400px] flex-col gap-3">
      {messages.length > 0 && (
        <ul className="flex flex-col gap-2">
          {messages.map((message) => (
            <li
              key={message.id}
              className="rounded-md border bg-muted/50 px-3 py-2 text-sm whitespace-pre-wrap"
            >
              {message.content}
              {message.mentions.length > 0 && (
                <span className="mt-1 block text-xs text-muted-foreground">
                  Mentioned {[...new Set(message.mentions)].join(", ")}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      <Mention
        value={value}
        onValueChange={setValue}
        inputValue={inputValue}
        onInputValueChange={setInputValue}
      >
        <MentionInput placeholder="Type @ to mention a user..." asChild>
          <Textarea ref={inputRef} />
        </MentionInput>
        <MentionContent>
          {users.map((user) => (
            <MentionItem
              key={user.id}
              value={user.name}
              className="flex-col items-start gap-0.5"
            >
              <span className="text-sm">{user.name}</span>
              <span className="text-xs text-muted-foreground">
                {user.email}
              </span>
            </MentionItem>
          ))}
        </MentionContent>
      </Mention>
      <Button onClick={onSend} disabled={!inputValue.trim()}>
        Send
      </Button>
    </div>
  );
}
