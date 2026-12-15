"use client";

import { type MentionData } from "@diceui/mention";
import * as React from "react";

import {
  Mention,
  MentionContent,
  MentionInput,
  MentionItem,
  MentionLabel,
} from "@/registry/bases/ui-sdk/ui/mention";
import { Textarea } from "@/registry/bases/ui-sdk/ui/textarea";

const users = [
  { name: "Olivia Martin", email: "olivia@email.com" },
  { name: "Isabella Nguyen", email: "isabella@email.com" },
  { name: "Emma Wilson", email: "emma@email.com" },
  { name: "Jackson Lee", email: "jackson@email.com" },
];

const channels = [
  { name: "general", topic: "Company updates" },
  { name: "design", topic: "Mockups and feedback" },
  { name: "engineering", topic: "Builds and reviews" },
  { name: "random", topic: "Everything else" },
];

export default function MentionMultipleTriggersDemo() {
  const [mentions, setMentions] = React.useState<MentionData[]>([]);

  function getNames(trigger: string) {
    const names = mentions
      .filter((mention) => mention.trigger === trigger)
      .map((mention) => mention.value);
    return names.length > 0 ? [...new Set(names)].join(", ") : "None";
  }

  return (
    <div className="flex w-full max-w-[400px] flex-col gap-3">
      <Mention trigger={["@", "#"]} onMentionsChange={setMentions}>
        <MentionLabel>Message</MentionLabel>
        <MentionInput
          placeholder="Type @ for a user or # for a channel..."
          asChild
        >
          <Textarea />
        </MentionInput>
        <MentionContent>
          {(trigger) =>
            trigger === "#"
              ? channels.map((channel) => (
                  <MentionItem key={channel.name} value={channel.name}>
                    <span className="text-sm">#{channel.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {channel.topic}
                    </span>
                  </MentionItem>
                ))
              : users.map((user) => (
                  <MentionItem key={user.name} value={user.name}>
                    <span className="text-sm">{user.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {user.email}
                    </span>
                  </MentionItem>
                ))
          }
        </MentionContent>
      </Mention>
      <div className="flex flex-col gap-1 text-xs text-muted-foreground">
        <span>Users: {getNames("@")}</span>
        <span>Channels: {getNames("#")}</span>
      </div>
    </div>
  );
}
