export function getInstallCommand(markdown: string) {
  const match = markdown.match(/npx shadcn@latest add "?(@diceui\/[\w-]+)"?/);
  return match ? `npx shadcn@latest add ${match[1]}` : null;
}
