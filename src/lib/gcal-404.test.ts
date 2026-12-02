import { describe, expect, it } from "vitest";
import { googleTimeBody, isGoogleNotFound, shouldKeepLocalMeetingEdit, tryEachAccount } from "./gcal-sync.server";

describe("isGoogleNotFound", () => {
  it("identifica respostas 404 e 410 do Google Agenda", () => {
    expect(isGoogleNotFound(new Error('Google Agenda falhou [404]: {"error":{"code":404,"message":"Not Found"}}'))).toBe(true);
    expect(isGoogleNotFound(new Error("Google Agenda falhou [410]: Resource has been deleted"))).toBe(true);
  });

  it("não trata erros de autenticação ou servidor como 404", () => {
    expect(isGoogleNotFound(new Error("Google Agenda falhou [401]: Unauthorized"))).toBe(false);
    expect(isGoogleNotFound(new Error("Google Agenda falhou [500]: Internal Error"))).toBe(false);
    expect(isGoogleNotFound(new Error("Network error"))).toBe(false);
  });
});

describe("shouldKeepLocalMeetingEdit", () => {
  it("preserva edição local quando o item foi movido no LUCK e o Google não é mais recente", () => {
    expect(
      shouldKeepLocalMeetingEdit(
        { synced_at: "2026-12-02T13:00:00Z", updated_at: "2026-12-02T13:02:00Z" },
        "2026-12-02T12:00:00Z",
      ),
    ).toBe(true);
  });

  it("permite atualização do Google quando o Google foi editado depois do LUCK", () => {
    expect(
      shouldKeepLocalMeetingEdit(
        { synced_at: "2026-12-02T13:00:00Z", updated_at: "2026-12-02T13:02:00Z" },
        "2026-12-02T13:05:00Z",
      ),
    ).toBe(false);
  });

  it("permite atualização do Google quando não houve edição local desde a última sync", () => {
    expect(
      shouldKeepLocalMeetingEdit(
        { synced_at: "2026-12-02T13:00:00Z", updated_at: "2026-12-02T13:00:01Z" },
        "2026-12-02T12:00:00Z",
      ),
    ).toBe(false);
  });
});
describe("googleTimeBody", () => {
  it("ao passar para horário, limpa o 'dia inteiro' (senão o Google responde 400)", () => {
    const b = googleTimeBody({ allDay: false, startIso: "2026-12-01T12:15:00.000Z", endIso: "2026-12-01T13:15:00.000Z" });
    expect(b.start).toEqual({ date: null, dateTime: "2026-12-01T12:15:00.000Z", timeZone: "America/Sao_Paulo" });
    expect(b.end.date).toBeNull();
  });

  it("ao passar para dia inteiro, limpa o horário", () => {
    const b = googleTimeBody({ allDay: true, day: "2026-12-01", nextDay: "2026-12-02" });
    expect(b.start).toEqual({ date: "2026-12-01", dateTime: null, timeZone: null });
    expect(b.end).toEqual({ date: "2026-12-02", dateTime: null, timeZone: null });
  });
});

describe("tryEachAccount", () => {
  const fail = (code: number) => () => Promise.reject(new Error(`Google Agenda falhou [${code}]: x`));

  it("mostra o erro real, e não o 404 da outra conta", async () => {
    const ops = [fail(400), fail(404)];
    let i = 0;
    const r = await tryEachAccount([{ key: "a" }, { key: "b" }], () => ops[i++]!());
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.gone).toBe(false);
      expect((r.error as Error).message).toContain("[400]");
    }
  });

  it("conta sem acesso (403) não impede recriar um evento que sumiu (404)", async () => {
    const ops = [fail(403), fail(404)];
    let i = 0;
    const r = await tryEachAccount([{ key: "a" }, { key: "b" }], () => ops[i++]!());
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.gone).toBe(true);
  });

  it("usa a conta que tem acesso", async () => {
    const ops = [fail(403), () => Promise.resolve("ok")];
    let i = 0;
    const r = await tryEachAccount([{ key: "a" }, { key: "b" }], () => ops[i++]!());
    expect(r).toEqual({ ok: true, value: "ok" });
  });
});
