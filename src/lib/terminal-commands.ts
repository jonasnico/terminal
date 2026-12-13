import { APP_ROUTES, withBase } from "../constants/routes";

export type TerminalSegment =
  | { kind: "text"; text: string }
  | { kind: "command"; text: string }
  | { kind: "link"; text: string; href: string; external?: boolean };

export type TerminalLine = TerminalSegment[];

export type TerminalAction =
  | { type: "noop" }
  | { type: "clear" }
  | { type: "navigate"; href: string }
  | { type: "output"; lines: TerminalLine[] };

const STATIC_COMMANDS = [
  "help",
  "ls",
  "cat bio.txt",
  "cat contact.txt",
  "uname -a",
  "clear",
] as const;

export function getCommandCompletions(rawInput: string): string[] {
  const normalized = rawInput.trimStart().toLowerCase();
  const candidates = [
    ...STATIC_COMMANDS,
    ...APP_ROUTES.map((route) => `cd ${route.slug}`),
  ];
  if (!normalized) return candidates;
  return candidates.filter((candidate) => candidate.startsWith(normalized));
}

export function evaluateTerminalCommand(
  rawInput: string,
  base: string
): TerminalAction {
  const command = rawInput.trim().toLowerCase();
  if (!command) {
    return { type: "noop" };
  }

  if (command === "clear") {
    return { type: "clear" };
  }

  if (command === "cd" || command.startsWith("cd ")) {
    const target = command.slice(2).trim().replace(/^\/+|\/+$/g, "");
    if (!target || target === "~") {
      return { type: "navigate", href: withBase(base) };
    }
    const route = APP_ROUTES.find((item) => item.slug === target);
    if (route) {
      return { type: "navigate", href: withBase(base, route.slug) };
    }
    return {
      type: "output",
      lines: [
        [{ kind: "text", text: `cd: no such page: ${target}` }],
        [
          {
            kind: "text",
            text: `Available pages: ${APP_ROUTES.map((r) => r.slug).join(", ")}`,
          },
        ],
      ],
    };
  }

  if (command === "help") {
    return {
      type: "output",
      lines: [
        [{ kind: "text", text: "Available commands:" }],
        [
          { kind: "command", text: "help" },
          { kind: "text", text: " - Show this help message" },
        ],
        [
          { kind: "command", text: "ls" },
          { kind: "text", text: " - List available pages and files" },
        ],
        [
          { kind: "command", text: "cd <page>" },
          {
            kind: "text",
            text: ` - Navigate to a page (${APP_ROUTES.map((r) => `cd ${r.slug}`).join(", ")})`,
          },
        ],
        [
          { kind: "command", text: "cat <file>" },
          { kind: "text", text: " - Read a file (cat bio.txt, cat contact.txt)" },
        ],
        [
          { kind: "command", text: "uname -a" },
          { kind: "text", text: " - Show system information" },
        ],
        [
          { kind: "command", text: "clear" },
          { kind: "text", text: " - Clear the terminal" },
        ],
      ],
    };
  }

  if (command === "ls") {
    return {
      type: "output",
      lines: [
        ...APP_ROUTES.map(
          (route): TerminalLine => [
            {
              kind: "link",
              text: `${route.label}/`,
              href: withBase(base, route.slug),
            },
          ]
        ),
        [{ kind: "text", text: "bio.txt" }],
        [{ kind: "text", text: "contact.txt" }],
      ],
    };
  }

  if (command === "cat bio.txt") {
    return {
      type: "output",
      lines: [
        [
          {
            kind: "text",
            text: "My name is Jonas and I am a developer from Norway.",
          },
        ],
      ],
    };
  }

  if (command === "cat contact.txt") {
    return {
      type: "output",
      lines: [
        [
          { kind: "text", text: "GitHub: " },
          {
            kind: "link",
            text: "github.com/jonasnico",
            href: "https://github.com/jonasnico",
            external: true,
          },
        ],
        [
          { kind: "text", text: "LinkedIn: " },
          {
            kind: "link",
            text: "linkedin.com/in/jonas-nicolaysen-66967611a",
            href: "https://linkedin.com/in/jonas-nicolaysen-66967611a",
            external: true,
          },
        ],
      ],
    };
  }

  if (command === "uname -a") {
    return {
      type: "output",
      lines: [
        [
          {
            kind: "text",
            text: `Jonas-OS 1.0.0 Darwin Kernel Version 22.5.0: ${new Date().toString()}; root:xnu-8796.121.2~5/RELEASE_ARM64_T8112`,
          },
        ],
        [{ kind: "text", text: "Tech Stack: Astro, TypeScript, CSS" }],
      ],
    };
  }

  return {
    type: "output",
    lines: [
      [{ kind: "text", text: `Command not found: ${command}` }],
      [{ kind: "text", text: "Type 'help' for a list of available commands." }],
    ],
  };
}
