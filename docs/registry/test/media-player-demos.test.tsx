import "@testing-library/jest-dom/vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import BaseAudioDemo from "@/registry/bases/base/examples/media-player-audio-demo";
import BasePlaylistDemo from "@/registry/bases/base/examples/media-player-playlist-demo";
import RadixAudioDemo from "@/registry/bases/radix/examples/media-player-audio-demo";
import RadixPlaylistDemo from "@/registry/bases/radix/examples/media-player-playlist-demo";

const TRACK_HOST =
  "https://incompetech.com/music/royalty-free/mp3-royaltyfree/";

function getAudio() {
  const audio = document.querySelector("audio");
  if (!audio) throw new Error("No audio element rendered");
  return audio;
}

function getCredit() {
  return document.querySelector("figcaption")?.textContent ?? "";
}

async function flushStore() {
  await act(async () => {});
}

describe.each([
  ["radix", RadixAudioDemo, RadixPlaylistDemo],
  ["base", BaseAudioDemo, BasePlaylistDemo],
])("media player audio demos (%s)", (_, AudioDemo, PlaylistDemo) => {
  beforeEach(() => {
    const proto = HTMLMediaElement.prototype;
    vi.spyOn(proto, "load").mockImplementation(() => {});
    vi.spyOn(proto, "play").mockResolvedValue();
    vi.spyOn(proto, "pause").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("plays a hosted track and credits it", async () => {
    render(<AudioDemo />);
    await flushStore();

    expect(getAudio().getAttribute("src")).toBe(`${TRACK_HOST}Carefree.mp3`);
    expect(getCredit()).toContain('"Carefree" Kevin MacLeod');
  });

  test("switches the playlist to the next hosted track", async () => {
    render(<PlaylistDemo />);
    await flushStore();

    expect(getAudio().getAttribute("src")).toBe(`${TRACK_HOST}Carefree.mp3`);

    fireEvent.click(screen.getByRole("button", { name: "Next track" }));
    await flushStore();

    expect(getAudio().getAttribute("src")).toBe(
      `${TRACK_HOST}Lobby%20Time.mp3`,
    );
    for (const title of ["Carefree", "Lobby Time", "Easy Lemon"]) {
      expect(getCredit()).toContain(`"${title}" Kevin MacLeod`);
    }
  });
});
