import { describe, expect, it } from "vitest";
import { isGoogleNotFound } from "./gcal-sync.server";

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