"use client";

import { useState } from "react";
import { Button, Card, Container, EmptyState, Field, Notice, PageHeader, inputCls, cx } from "@/components/ui";
import { useMe, useStore } from "@/lib/store";
import { fmtDate, useT } from "@/lib/i18n";
import type { ComplaintCategory } from "@/lib/types";

const categories: { id: ComplaintCategory; label: string }[] = [
  { id: "water", label: "Water supply" },
  { id: "roads", label: "Roads and potholes" },
  { id: "electricity", label: "Power cuts" },
  { id: "sanitation", label: "Garbage and drains" },
  { id: "streetlight", label: "Street lights" },
];

const statusLabel = { open: "Open", "in-progress": "In progress", resolved: "Resolved" };
const statusTone = { open: "bg-info-bg text-ink", "in-progress": "bg-warn-bg text-warn", resolved: "bg-ok-bg text-ok" };

export default function ComplaintsPage() {
  const t = useT();
  const me = useMe();
  const all = useStore((s) => s.complaints);
  const fileComplaint = useStore((s) => s.fileComplaint);
  const updateComplaint = useStore((s) => s.updateComplaint);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState<Record<string, { ok: boolean; text: string }>>({});
  const people = useStore((s) => s.people);
  const staff = me.role !== "citizen";
  // officers and admins follow every complaint; citizens see their own
  const mine = staff ? [...all].sort((a, b) => b.createdAt.localeCompare(a.createdAt)) : all.filter((c) => c.ownerId === me.id);
  const [category, setCategory] = useState<ComplaintCategory>("water");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  return (
    <>
      <PageHeader
        title={t("complaints")}
        lead={
          staff
            ? "Problems reported by citizens. Update each one as the work moves forward; the citizen sees every update."
            : "Report a local problem. It goes straight to the right department, and you can follow it here."
        }
      />
      <Container className={cx("grid gap-8 py-10", !staff && "lg:grid-cols-[1fr_1.1fr]")}>
        {!staff && (
        <Card className="h-fit">
          <h2 className="text-[1.3rem]">Report a problem</h2>
          <form
            className="mt-5 flex flex-col gap-4"
            data-form="complaint"
            onSubmit={(e) => {
              e.preventDefault();
              const r = fileComplaint({ category, location, description });
              setMsg(r.ok ? { ok: true, text: `Complaint registered. Number ${r.value}.` } : { ok: false, text: r.reason });
              if (r.ok) {
                setLocation("");
                setDescription("");
              }
            }}
          >
            <Field id="c-cat" label="What is the problem about?">
              <select id="c-cat" className={inputCls} value={category} onChange={(e) => setCategory(e.target.value as ComplaintCategory)}>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="c-loc" label="Where is it?" help="Street, landmark or ward">
              <input id="c-loc" className={inputCls} value={location} onChange={(e) => setLocation(e.target.value)} />
            </Field>
            <Field id="c-desc" label="Describe the problem">
              <textarea id="c-desc" rows={4} className={inputCls} value={description} onChange={(e) => setDescription(e.target.value)} />
            </Field>
            {msg && <Notice tone={msg.ok ? "ok" : "bad"}>{msg.text}</Notice>}
            <Button type="submit">Send complaint</Button>
          </form>
        </Card>
        )}
        <div>
          <h2 className="text-[1.3rem]">{staff ? `All complaints (${mine.length})` : "Your complaints"}</h2>
          {me.role === "admin" && (
            <div className="mt-3">
              <Notice>You are viewing complaints as an admin. Only officers can update them, so the update buttons are hidden.</Notice>
            </div>
          )}
          {mine.length === 0 ? (
            <div className="mt-4">
              <EmptyState title="No complaints yet" />
            </div>
          ) : (
            <ul className="mt-4 flex flex-col gap-3">
              {mine.map((c) => (
                <li key={c.id}>
                  <Card>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium">{categories.find((x) => x.id === c.category)?.label}</p>
                        <p className="text-[0.9rem] text-ink-soft">
                          {staff && <>{people.find((p) => p.id === c.ownerId)?.name} · </>}
                          <span className="num">{c.id}</span> · {c.location} · {fmtDate(c.createdAt)}
                        </p>
                      </div>
                      <span className={`rounded-full px-3 py-1 text-[0.85rem] font-semibold whitespace-nowrap ${statusTone[c.status]}`}>{statusLabel[c.status]}</span>
                    </div>
                    <p className="mt-3">{c.description}</p>
                    {c.updatedAt && (
                      <p className="mt-3 rounded-xl bg-info-bg px-4 py-3 text-[0.95rem]">
                        <b>
                          {statusLabel[c.status]} · {c.updatedBy}, {fmtDate(`${c.updatedAt}Z`)}
                        </b>
                        {c.note && <span className="block">{c.note}</span>}
                      </p>
                    )}
                    {me.role === "officer" && c.status !== "resolved" && (
                      <div className="mt-4 border-t-2 border-sand-2 pt-4" data-complaint={c.id}>
                        <Field id={`n-${c.id}`} label="Note for the citizen (optional)">
                          <input
                            id={`n-${c.id}`}
                            className={inputCls}
                            placeholder="e.g. Electrician sent on 3 Dec"
                            value={notes[c.id] ?? ""}
                            onChange={(e) => setNotes({ ...notes, [c.id]: e.target.value })}
                          />
                        </Field>
                        <div className="mt-3 flex flex-wrap gap-2">
                          {(c.status === "open" ? (["in-progress", "resolved"] as const) : (["resolved"] as const)).map((next) => (
                            <Button
                              key={next}
                              variant={next === "resolved" ? "primary" : "secondary"}
                              onClick={() => {
                                const r = updateComplaint(c.id, next, notes[c.id]);
                                setSaved({ ...saved, [c.id]: r.ok ? { ok: true, text: `Marked ${statusLabel[next].toLowerCase()}. The citizen can see it now.` } : { ok: false, text: r.reason } });
                                if (r.ok) setNotes({ ...notes, [c.id]: "" });
                              }}
                            >
                              Mark {statusLabel[next].toLowerCase()}
                            </Button>
                          ))}
                        </div>
                      </div>
                    )}
                    {me.role === "officer" && saved[c.id] && (
                      <div className="mt-3">
                        <Notice tone={saved[c.id].ok ? "ok" : "bad"}>{saved[c.id].text}</Notice>
                      </div>
                    )}
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Container>
    </>
  );
}
