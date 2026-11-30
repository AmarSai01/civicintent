"use client";

import { Container, Notice, PageHeader } from "@/components/ui";

export default function EnginePage() {
  return (
    <>
      <PageHeader title="How the engine works" lead="The live action graph, the planner and the safety checks behind every task." />
      <Container className="py-10">
        <Notice>The interactive engine view arrives with the intent engine (Day 2).</Notice>
      </Container>
    </>
  );
}
