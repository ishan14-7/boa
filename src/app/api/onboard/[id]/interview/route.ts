import { handle } from "@/server/http";
import { answerQuestion, interviewState } from "@/server/onboarding";

export const GET = handle<{ id: string }>(async (_req, { id }) => await interviewState(id));

export const POST = handle<{ id: string }>(async (req, { id }) => {
  const { qid, values, other } = (await req.json()) as { qid: string; values: string[]; other?: string };
  const r = await answerQuestion(id, qid, values ?? [], other);
  return { ...r, state: await interviewState(id) };
});
