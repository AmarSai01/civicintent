"use client";

import { useState } from "react";
import { FileText, Upload } from "lucide-react";
import { Button, Card, Container, EmptyState, Field, PageHeader, inputCls } from "@/components/ui";
import { useMe, useStore } from "@/lib/store";
import { docKindLabel } from "@/lib/seed";
import { pick, useT } from "@/lib/i18n";
import type { DocKind } from "@/lib/types";

export default function DocumentsPage() {
  const t = useT();
  const me = useMe();
  const lang = useStore((s) => s.lang);
  const all = useStore((s) => s.documents);
  const uploadDoc = useStore((s) => s.uploadDoc);
  const mine = all.filter((d) => d.ownerId === me.id);
  const [kind, setKind] = useState<DocKind>("photo");
  const [title, setTitle] = useState("");

  return (
    <>
      <PageHeader title={t("documents")} lead="Upload a document once and reuse it in every application. CivicIntent attaches the right one for you." />
      <Container className="grid gap-8 py-10 lg:grid-cols-[1.4fr_1fr]">
        <div>
          {mine.length === 0 ? (
            <EmptyState title="Your locker is empty">Add your ID and address proof first; most services need them.</EmptyState>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {mine.map((d) => (
                <li key={d.id}>
                  <Card className="flex h-full gap-3">
                    <FileText className="mt-1 shrink-0" aria-hidden />
                    <div>
                      <p className="font-medium">{d.title}</p>
                      <p className="text-[0.9rem] text-ink-soft">
                        {pick(docKindLabel[d.kind], lang)} · added {d.uploadedOn}
                      </p>
                      {d.quality === "unclear" && <span className="mt-2 inline-block rounded-full bg-warn-bg px-2 py-0.5 text-[0.875rem] font-medium text-warn">May be unclear</span>}
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </div>
        <Card className="h-fit">
          <h2 className="text-[1.3rem]">Add a document</h2>
          <form
            className="mt-5 flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              uploadDoc(kind, title.trim() || docKindLabel[kind].en);
              setTitle("");
            }}
          >
            <Field id="u-kind" label="Type of document">
              <select id="u-kind" className={inputCls} value={kind} onChange={(e) => setKind(e.target.value as DocKind)}>
                {Object.entries(docKindLabel).map(([k, v]) => (
                  <option key={k} value={k}>
                    {pick(v, lang)}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="u-title" label="Name it" help="e.g. Passport photo 2026">
              <input id="u-title" className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} />
            </Field>
            <Field id="u-file" label="File" help="Demo only: no file leaves your computer.">
              <input id="u-file" type="file" className="w-full max-w-full min-w-0 text-[0.95rem] file:mr-3 file:min-h-11 file:rounded-lg file:border-0 file:bg-sand-2 file:px-4 file:font-medium" />
            </Field>
            <Button type="submit">
              <Upload size={18} aria-hidden /> Save to locker
            </Button>
          </form>
        </Card>
      </Container>
    </>
  );
}
