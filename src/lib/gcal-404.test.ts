import { describe, expect, it } from "vitest";
import { isGoogleNotFound, shouldKeepLocalMeetingEdit } from "./gcal-sync.server";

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