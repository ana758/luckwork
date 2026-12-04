import { describe, expect, it } from "vitest";
import { shouldUseMeetingColor } from "./sources";

describe("shouldUseMeetingColor — vermelho só para reunião explícita", () => {
  it("não transforma uma tarefa em reunião pela palavra no título", () => {
    expect(
      shouldUseMeetingColor({
        title: "Treinar reunião",
        source: "angi",
        is_meeting: false,
        meeting_type: "Compromisso",
      }),
    ).toBe(false);
  });

  it("usa vermelho quando o item foi criado no quadro Reunião", () => {
    expect(
      shouldUseMeetingColor({
        title: "Treinamento",
        source: "bruna",
        is_meeting: true,
        meeting_type: "Reunião",
      }),
    ).toBe(true);
  });

  it("não usa vermelho só porque a empresa é Angi", () => {
    expect(shouldUseMeetingColor({ source: "angi", is_meeting: false })).toBe(false);
  });

  it("preserva reuniões antigas marcadas pelo tipo, sem olhar o título", () => {
    expect(shouldUseMeetingColor({ title: "Alinhamento", meeting_type: "Reunião" })).toBe(true);
    expect(shouldUseMeetingColor({ title: "Reunião", meeting_type: "Compromisso" })).toBe(false);
  });
});
