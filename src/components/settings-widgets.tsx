"use client";

import { RefreshCw } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { clearDemoData, saveTemplate, syncNow } from "@/app/actions";
import { DEFAULT_TEMPLATES, TEMPLATE_INFO, type TemplateKey } from "@/lib/templates";
import { useAction } from "./use-action";

export function SyncButton({ disabled }: { disabled?: boolean }) {
  const { run, pending } = useAction();
  return (
    <button disabled={disabled || pending} onClick={() => run(() => syncNow())} className="btn btn-primary">
      <motion.span animate={pending ? { rotate: 360 } : { rotate: 0 }} transition={pending ? { repeat: Infinity, duration: 0.9, ease: "linear" } : { duration: 0 }} className="inline-flex">
        <RefreshCw className="size-4" />
      </motion.span>
      {pending ? "Syncing" : "Sync now"}
    </button>
  );
}

export function ClearDemoButton() {
  const { run, pending } = useAction();
  return (
    <button disabled={pending} onClick={() => confirm("Remove the demo orgs, repos, loops and inbox items?") && run(() => clearDemoData())} className="btn btn-quiet">
      Clear demo data
    </button>
  );
}

export function TemplateEditor({ templateKey, saved }: { templateKey: TemplateKey; saved?: string }) {
  const { run, pending } = useAction();
  const info = TEMPLATE_INFO[templateKey];
  const [text, setText] = useState(saved ?? DEFAULT_TEMPLATES[templateKey]);
  const isDefault = text.trim() === DEFAULT_TEMPLATES[templateKey];
  const id = `template-${templateKey}`;

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-ink">{info.label}</label>
      <p className="text-xs text-ink-3">
        {info.hint} Use {info.placeholders.map((p, i) => (
          <span key={p}>{i > 0 && " and "}<code className="rounded bg-panel-2 px-1 text-ink">{`{${p}}`}</code></span>
        ))}.
      </p>
      <textarea id={id} value={text} onChange={(e) => setText(e.target.value)} rows={4} maxLength={1000} className="field mt-2 resize-y" />
      <div className="mt-2 flex gap-2">
        <button disabled={pending || text.trim() === (saved ?? DEFAULT_TEMPLATES[templateKey])} onClick={() => run(() => saveTemplate(templateKey, isDefault ? "" : text))} className="btn btn-primary">
          Save
        </button>
        {!isDefault && (
          <button disabled={pending} onClick={() => { setText(DEFAULT_TEMPLATES[templateKey]); run(() => saveTemplate(templateKey, "")); }} className="btn btn-ghost">
            Restore default
          </button>
        )}
      </div>
    </div>
  );
}
