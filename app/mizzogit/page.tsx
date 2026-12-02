
"use client";

import { useMemo, useState } from "react";

type ProjectFile = {
  name: string;
  path: string;
  type: string;
  content: string;
};

const initialFiles: ProjectFile[] = [
  {
    name: "page.tsx",
    path: "app/page.tsx",
    type: "tsx",
    content: `import React from "react";

export default function HomePage() {
  return (
    <main className="min-h-screen">
      <section className="container mx-auto">
        <h1>Welcome to Shaddyna</h1>
        <p>Human centered commerce.</p>
      </section>
    </main>
  );
}`,
  },
  {
    name: "layout.tsx",
    path: "app/layout.tsx",
    type: "tsx",
    content: `import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Shaddyna",
  description: "Commerce platform",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}`,
  },
  {
    name: "globals.css",
    path: "app/globals.css",
    type: "css",
    content: `@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  --background: #080b10;
  --foreground: #f5f5f5;
}

body {
  background: var(--background);
  color: var(--foreground);
}`,
  },
  {
    name: "user.model.ts",
    path: "models/user.model.ts",
    type: "ts",
    content: `import mongoose, { Schema } from "mongoose";

const UserSchema = new Schema({
  name: {
    type: String,
    required: true,
  },
  email: {
    type: String,
    unique: true,
  },
  role: {
    type: String,
    default: "customer",
  },
}, {
  timestamps: true,
});

export default mongoose.models.User ||
  mongoose.model("User", UserSchema);`,
  },
  {
    name: "package.json",
    path: "package.json",
    type: "json",
    content: `{
  "name": "shaddyna",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start"
  }
}`,
  },
];

const fileIcon = (type: string) => {
  const icons: Record<string, string> = {
    tsx: "⚛",
    ts: "TS",
    css: "#",
    json: "{ }",
  };
  return icons[type] || "📄";
};

export default function MizzoGitStudio() {
  const [files, setFiles] = useState(initialFiles);
  const [activeFile, setActiveFile] = useState("app/page.tsx");
  const [openTabs, setOpenTabs] = useState([
    "app/page.tsx",
    "app/layout.tsx",
  ]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activePanel, setActivePanel] = useState("editor");
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [terminalCommand, setTerminalCommand] = useState("");
  const [terminalHistory, setTerminalHistory] = useState<string[]>([
    "$ mizzogit status",
    "On branch main",
    "Working tree ready.",
  ]);
  const [saved, setSaved] = useState(true);
  const [notice, setNotice] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [future, setFuture] = useState<string[]>([]);

  const currentFile = files.find((f) => f.path === activeFile);

  const currentContent = currentFile?.content || "";

  const lines = useMemo(
    () => currentContent.split("\n"),
    [currentContent]
  );

  const folders = [
    {
      name: "app",
      files: ["app/page.tsx", "app/layout.tsx", "app/globals.css"],
    },
    {
      name: "models",
      files: ["models/user.model.ts"],
    },
  ];

  const updateContent = (value: string) => {
    if (!currentFile) return;

    setHistory((prev) => [...prev, currentContent]);
    setFuture([]);

    setFiles((prev) =>
      prev.map((file) =>
        file.path === activeFile
          ? { ...file, content: value }
          : file
      )
    );

    setSaved(false);
  };

  const openFile = (path: string) => {
    setActiveFile(path);
    setOpenTabs((prev) =>
      prev.includes(path) ? prev : [...prev, path]
    );
    setSidebarOpen(false);
    setActivePanel("editor");
  };

  const closeTab = (path: string) => {
    const remaining = openTabs.filter((tab) => tab !== path);
    setOpenTabs(remaining);

    if (activeFile === path && remaining.length) {
      setActiveFile(remaining[remaining.length - 1]);
    }
  };

  const undo = () => {
    if (!history.length || !currentFile) return;

    const previous = history[history.length - 1];

    setFuture((prev) => [...prev, currentContent]);
    setHistory((prev) => prev.slice(0, -1));

    setFiles((prev) =>
      prev.map((file) =>
        file.path === activeFile
          ? { ...file, content: previous }
          : file
      )
    );

    setSaved(false);
  };

  const redo = () => {
    if (!future.length || !currentFile) return;

    const next = future[future.length - 1];

    setHistory((prev) => [...prev, currentContent]);
    setFuture((prev) => prev.slice(0, -1));

    setFiles((prev) =>
      prev.map((file) =>
        file.path === activeFile
          ? { ...file, content: next }
          : file
      )
    );

    setSaved(false);
  };

  const notify = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 2400);
  };

  const saveFile = () => {
    setSaved(true);
    notify("Changes saved locally (demo)");
  };

  const runCommand = () => {
    if (!terminalCommand.trim()) return;

    setTerminalHistory((prev) => [
      ...prev,
      `$ ${terminalCommand}`,
      "Remote terminal is not connected yet.",
    ]);

    setTerminalCommand("");
  };

  const visibleFiles = files.filter(
    (file) =>
      !search ||
      file.path.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <main className="min-h-screen bg-[#080b10] text-[#e5e7eb] flex justify-center">
      <div className="relative flex min-h-screen w-full max-w-[480px] flex-col overflow-hidden border-x border-white/[0.07] bg-[#0b0e14] shadow-2xl">

        {/* TOP HEADER */}
        <header className="flex h-[62px] shrink-0 items-center justify-between border-b border-white/[0.07] px-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#e65d19] text-lg font-black text-white shadow-lg shadow-orange-950/40">
              M
            </div>
            <div>
              <div className="text-[14px] font-bold tracking-wide">
                Mizzo<span className="text-[#f07836]">Git</span>
                <span className="ml-1.5 text-[10px] font-medium text-gray-600">STUDIO</span>
              </div>
              {/* <div className="text-[10px] text-gray-500">
                Developer workspace
              </div> */}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSearchOpen(!searchOpen)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.07] text-gray-400 hover:bg-white/5"
              title="Search"
            >
              ⌕
            </button>
            <button
              onClick={saveFile}
              className="rounded-lg bg-[#e65d19] px-3 py-2 text-xs font-bold text-white hover:bg-orange-600"
            >
              Save
            </button>
          </div>
        </header>

        {/* REPOSITORY BAR */}
        <div className="flex h-[47px] shrink-0 items-center justify-between border-b border-white/[0.07] bg-[#0e121a] px-4">
          <div className="flex min-w-0 items-center gap-2">
            <span className="text-orange-400">⌘</span>
            <span className="truncate text-xs font-semibold">shaddyna</span>
            <span className="rounded bg-white/[0.06] px-1.5 py-0.5 text-[9px] text-gray-400">
              PRIVATE
            </span>
          </div>

          <button
            onClick={() => setActivePanel("source")}
            className="flex items-center gap-1.5 rounded-md px-2 py-1 text-[10px] text-gray-400 hover:bg-white/5"
          >
            <span className="text-green-400">●</span>
            main
            <span>⌄</span>
          </button>
        </div>

        {/* SEARCH */}
        {searchOpen && (
          <div className="border-b border-white/[0.07] p-3">
            <input
              autoFocus
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search project files..."
              className="w-full rounded-lg border border-white/10 bg-[#131923] px-3 py-2.5 text-sm outline-none focus:border-orange-500"
            />
          </div>
        )}

        {/* TOOLBAR */}
        <div className="flex h-[43px] shrink-0 items-center justify-between border-b border-white/[0.07] px-3">
          <div className="flex items-center gap-1">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className={`rounded-lg px-3 py-2 text-xs ${sidebarOpen ? "bg-orange-500/15 text-orange-400" : "text-gray-400 hover:bg-white/5"}`}
            >
              ☷ Files
            </button>
            <button
              onClick={() => setActivePanel("source")}
              className={`rounded-lg px-3 py-2 text-xs ${activePanel === "source" ? "bg-orange-500/15 text-orange-400" : "text-gray-400 hover:bg-white/5"}`}
            >
              ⎇ Source
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={undo}
              className="h-8 w-8 rounded-lg text-gray-400 hover:bg-white/5"
              title="Undo"
            >
              ↶
            </button>
            <button
              onClick={redo}
              className="h-8 w-8 rounded-lg text-gray-400 hover:bg-white/5"
              title="Redo"
            >
              ↷
            </button>
            <button
              onClick={() => setTerminalOpen(!terminalOpen)}
              className="h-8 w-8 rounded-lg text-gray-400 hover:bg-white/5"
              title="Terminal"
            >
              ▣
            </button>
          </div>
        </div>

        {/* MAIN WORKSPACE */}
        <div className="relative flex min-h-0 flex-1 flex-col">

          {/* FILE EXPLORER DRAWER */}
          {sidebarOpen && (
            <div className="absolute inset-0 z-30 bg-black/60">
              <div className="h-full w-[78%] max-w-[310px] border-r border-white/10 bg-[#10151e] shadow-2xl">
                <div className="flex h-12 items-center justify-between border-b border-white/10 px-4">
                  <span className="text-[11px] font-bold tracking-widest text-gray-400">
                    EXPLORER
                  </span>
                  <button
                    onClick={() => setSidebarOpen(false)}
                    className="text-gray-400"
                  >
                    ✕
                  </button>
                </div>

                <div className="px-3 py-3">
                  <div className="mb-3 flex items-center justify-between px-2">
                    <span className="text-xs font-bold">SHADDYNA</span>
                    <span className="text-gray-600">···</span>
                  </div>

                  {folders.map((folder) => (
                    <div key={folder.name} className="mb-4">
                      <div className="mb-1 flex items-center gap-2 px-2 py-2 text-xs font-semibold text-gray-300">
                        <span className="text-orange-400">▾</span>
                        <span>📁</span>
                        {folder.name}
                      </div>

                      {folder.files.map((path) => {
                        const file = files.find((f) => f.path === path);
                        if (!file || (search && !visibleFiles.includes(file))) return null;

                        return (
                          <button
                            key={path}
                            onClick={() => openFile(path)}
                            className={`flex w-full items-center gap-2 rounded-md px-3 py-2.5 text-left text-xs ${activeFile === path ? "bg-orange-500/15 text-orange-300" : "text-gray-400 hover:bg-white/5"}`}
                          >
                            <span className="w-5 text-center text-[10px] text-orange-400">
                              {fileIcon(file.type)}
                            </span>
                            {file.name}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>

                <div className="absolute bottom-5 left-4 text-[10px] text-gray-600">
                  MizzoGit Workspace · v0.1
                </div>
              </div>
            </div>
          )}

          {/* SOURCE CONTROL PANEL */}
          {activePanel === "source" ? (
            <div className="flex-1 overflow-y-auto p-5">
              <div className="mb-6">
                <div className="text-lg font-bold">Source Control</div>
                <p className="mt-1 text-xs text-gray-500">
                  Manage your project changes.
                </p>
              </div>

              <div className="mb-5 rounded-xl border border-white/[0.07] bg-[#111720] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-xs font-semibold">Current branch</span>
                  <span className="rounded bg-green-500/10 px-2 py-1 text-[10px] text-green-400">
                    main
                  </span>
                </div>
                <div className="text-xs text-gray-500">
                  Repository: shaddyna
                </div>
                <div className="mt-2 text-xs text-gray-500">
                  Remote: origin
                </div>
              </div>

              <div className="mb-4 flex items-center justify-between">
                <span className="text-xs font-bold">CHANGES</span>
                <span className="rounded-full bg-orange-500/15 px-2 py-1 text-[10px] text-orange-400">
                  {saved ? 0 : 1} modified
                </span>
              </div>

              {!saved ? (
                <div className="rounded-xl border border-white/[0.07] bg-[#111720] p-3">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-yellow-400">M</span>
                    {currentFile?.name}
                  </div>
                </div>
              ) : (
                <div className="py-8 text-center text-xs text-gray-600">
                  No pending changes.
                </div>
              )}

              <button
                onClick={() => notify("Commit interface coming soon")}
                className="mt-5 w-full rounded-xl bg-[#e65d19] py-3 text-xs font-bold text-white"
              >
                + Create Commit
              </button>

              <div className="mt-3 grid grid-cols-2 gap-3">
                <button
                  onClick={() => notify("Push will connect to Render")}
                  className="rounded-xl border border-white/10 bg-[#151c26] py-3 text-xs font-semibold"
                >
                  ↑ Push
                </button>
                <button
                  onClick={() => notify("Pull will connect to Render")}
                  className="rounded-xl border border-white/10 bg-[#151c26] py-3 text-xs font-semibold"
                >
                  ↓ Pull
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* OPEN FILE TABS */}
              <div className="flex h-[43px] shrink-0 items-stretch overflow-x-auto border-b border-white/[0.07] bg-[#0d1118] scrollbar-hide">
                {openTabs.map((tab) => {
                  const file = files.find((f) => f.path === tab);
                  if (!file) return null;

                  return (
                    <div
                      key={tab}
                      className={`flex shrink-0 items-center gap-2 border-r border-white/[0.06] px-3 text-xs ${activeFile === tab ? "border-t-2 border-t-orange-500 bg-[#141a24] text-white" : "text-gray-500"}`}
                    >
                      <button onClick={() => setActiveFile(tab)}>
                        <span className="mr-1.5 text-orange-400">{fileIcon(file.type)}</span>
                        {file.name}
                      </button>
                      <button
                        onClick={() => closeTab(tab)}
                        className="text-gray-600 hover:text-white"
                      >
                        ×
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* BREADCRUMB */}
              <div className="flex h-[35px] shrink-0 items-center gap-2 overflow-hidden border-b border-white/[0.05] px-4 text-[10px] text-gray-500">
                <span>shaddyna</span>
                <span>/</span>
                <span>{activeFile}</span>
                <span className="ml-auto text-gray-600">
                  {saved ? "● Saved" : "● Unsaved"}
                </span>
              </div>

              {/* EDITOR */}
              <div className="flex min-h-0 flex-1 flex-col bg-[#0b0e14]">
                <div className="flex shrink-0 items-center justify-between px-4 py-2">
                  <span className="text-[10px] text-gray-600">
                    {currentFile?.type.toUpperCase() || "TEXT"} · UTF-8
                  </span>
                  <span className="text-[10px] text-gray-600">
                    {lines.length} lines
                  </span>
                </div>

                <div className="flex min-h-0 flex-1 overflow-hidden">
                  <div className="w-10 shrink-0 overflow-hidden bg-[#0b0e14] pt-1 text-right text-[11px] leading-[23px] text-[#454c5a]">
                    {lines.map((_, i) => (
                      <div key={i} className="pr-2">
                        {i + 1}
                      </div>
                    ))}
                  </div>

                  <textarea
                    value={currentContent}
                    onChange={(e) => updateContent(e.target.value)}
                    spellCheck={false}
                    autoCapitalize="off"
                    autoCorrect="off"
                    className="min-h-full w-full resize-none overflow-auto border-0 bg-transparent px-3 pb-8 pt-1 font-mono text-[12px] leading-[23px] text-[#c9d4e4] outline-none selection:bg-orange-500/30"
                    style={{ tabSize: 2 }}
                    placeholder="Start writing code..."
                  />
                </div>

                {/* EDITOR INFO */}
                <div className="flex h-8 shrink-0 items-center justify-between border-t border-white/[0.06] px-4 text-[9px] text-gray-600">
                  <span>Ln {lines.length}, Col 1</span>
                  <span>Spaces: 2 · {currentFile?.type}</span>
                </div>
              </div>
            </>
          )}

          {/* TERMINAL PANEL */}
          {terminalOpen && (
            <div className="absolute inset-x-0 bottom-0 z-20 flex h-[42%] flex-col border-t border-white/10 bg-[#10151d] shadow-2xl">
              <div className="flex h-11 shrink-0 items-center justify-between border-b border-white/[0.07] px-4">
                <span className="text-xs font-bold tracking-widest text-gray-300">
                  TERMINAL
                </span>
                <button
                  onClick={() => setTerminalOpen(false)}
                  className="text-gray-500"
                >
                  ✕
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 font-mono text-[11px] leading-6">
                {terminalHistory.map((line, i) => (
                  <div
                    key={i}
                    className={line.startsWith("$") ? "text-green-400" : "text-gray-400"}
                  >
                    {line}
                  </div>
                ))}
              </div>

              <div className="flex shrink-0 items-center gap-2 border-t border-white/[0.07] p-3">
                <span className="text-green-400">$</span>
                <input
                  value={terminalCommand}
                  onChange={(e) => setTerminalCommand(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && runCommand()}
                  placeholder="Enter command..."
                  className="min-w-0 flex-1 bg-transparent text-xs font-mono outline-none"
                />
                <button
                  onClick={runCommand}
                  className="rounded-lg bg-orange-500 px-3 py-2 text-xs font-bold"
                >
                  Run
                </button>
              </div>
            </div>
          )}
        </div>

        {/* BOTTOM NAVIGATION */}
        <footer className="flex h-[67px] shrink-0 items-center justify-around border-t border-white/[0.08] bg-[#0e121a] px-2 pb-1">
          {[
            { id: "editor", icon: "⌨", label: "Editor" },
            { id: "source", icon: "⑂", label: "Source" },
            { id: "terminal", icon: "▣", label: "Terminal" },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => {
                if (item.id === "terminal") {
                  setTerminalOpen(!terminalOpen);
                } else {
                  setActivePanel(item.id);
                  setTerminalOpen(false);
                }
              }}
              className={`flex min-w-[75px] flex-col items-center gap-1 rounded-xl py-2 text-[10px] ${activePanel === item.id || (item.id === "terminal" && terminalOpen) ? "text-orange-400" : "text-gray-500"}`}
            >
              <span className="text-lg">{item.icon}</span>
              {item.label}
            </button>
          ))}
          <button
            onClick={() => notify("Workspace settings coming soon")}
            className="flex min-w-[65px] flex-col items-center gap-1 py-2 text-[10px] text-gray-500"
          >
            <span className="text-lg">⚙</span>
            Settings
          </button>
        </footer>

        {/* STATUS BAR */}
        <div className="flex h-[23px] shrink-0 items-center justify-between bg-[#d95b1d] px-3 text-[9px] font-semibold text-white">
          <span>⑂ main</span>
          <span>MIZZO CLOUD WORKSPACE</span>
          <span>UTF-8</span>
        </div>

        {/* NOTIFICATION */}
        {notice && (
          <div className="absolute bottom-24 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-xl border border-white/10 bg-[#242c39] px-4 py-3 text-xs font-medium text-white shadow-2xl">
            {notice}
          </div>
        )}
      </div>
    </main>
  );
}
