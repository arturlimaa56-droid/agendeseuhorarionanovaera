import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { reviewInput, reviewDeleteInput } from "../lib/review-validation";

const html = readFileSync("public/nova-era.html", "utf8");
const rules = html.slice(html.indexOf("function shopClock("), html.indexOf("/* ---------- novas funções: interface"));
const load = new Function(`
  var BARBERS=[{id:'b1'},{id:'b2'}],DAYN=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
  function iso(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
  function tm(t){var p=t.split(':');return +p[0]*60+ +p[1]}
  ${rules};return {openingState,shopClock,reviewSummary,cardState};
`);
const { openingState, shopClock, reviewSummary, cardState } = load();
const slots = ["09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "14:00", "14:30", "15:00", "15:30", "16:00", "16:30", "17:00", "17:30", "18:00", "18:30"];
const clock = (day: number, hour: number, minute = 0) => new Date(2026, 11, day, hour, minute);

describe("Faixa de funcionamento", () => {
  it("abre às 09:00 e informa o fechamento às 12:00", () => {
    expect(openingState({}, clock(14, 9), slots)).toEqual({ open: true, text: "Aberto agora · fecha às 12:00" });
  });
  it("fecha no intervalo e reabre hoje às 14:00", () => {
    expect(openingState({}, clock(14, 12), slots)).toEqual({ open: false, text: "Fechado · abre hoje às 14:00" });
  });
  it("mostra o fechamento às 19:00 durante a tarde", () => {
    expect(openingState({}, clock(14, 18, 59), slots)).toEqual({ open: true, text: "Aberto agora · fecha às 19:00" });
  });
  it("encerra às 19:00 e mostra a próxima abertura", () => {
    expect(openingState({}, clock(14, 19), slots)).toEqual({ open: false, text: "Fechado · abre amanhã às 09:00" });
  });
  it("não abre no domingo", () => {
    expect(openingState({}, clock(13, 10), slots)).toEqual({ open: false, text: "Fechado · abre amanhã às 09:00" });
  });
  it("pula dias fechados para toda a barbearia", () => {
    expect(openingState({ closed: [{ d: "2026-12-14", b: "all" }] }, clock(13, 10), slots).text).toBe("Fechado · abre Ter, 15/12 às 09:00");
  });
  it("considera fechado quando os dois profissionais não atendem", () => {
    const closed = [{ d: "2026-12-14", b: "b1" }, { d: "2026-12-14", b: "b2" }];
    expect(openingState({ closed }, clock(14, 10), slots).open).toBe(false);
  });
  it("continua aberto quando um profissional pode atender", () => {
    expect(openingState({ closed: [{ d: "2026-12-14", b: "b1" }] }, clock(14, 10), slots).open).toBe(true);
  });
  it("usa o horário brasileiro, não o horário do aparelho", () => {
    const time = shopClock(new Date("2026-12-14T12:00:00Z"));
    expect(time.getHours()).toBe(9);
    expect(openingState({}, time, slots).open).toBe(true);
  });
});

describe("Avaliações", () => {
  it("aceita somente notas inteiras entre 1 e 5", () => {
    for (const rating of [0, 6, 1.5]) expect(reviewInput.safeParse({ name: "Ana", rating }).success).toBe(false);
    for (const rating of [1, 2, 3, 4, 5]) expect(reviewInput.safeParse({ name: "Ana", rating }).success).toBe(true);
  });
  it("exige nome e permite comentário ausente", () => {
    expect(reviewInput.safeParse({ name: "  ", rating: 5 }).success).toBe(false);
    expect(reviewInput.parse({ name: " Ana ", rating: 5 })).toEqual({ name: "Ana", rating: 5, comment: "" });
  });
  it("calcula a média e o total de todas as avaliações", () => {
    expect(reviewSummary([{ rating: 5 }, { rating: 4 }, { rating: 3 }])).toEqual({ total: 3, average: 4 });
    expect(reviewSummary([])).toEqual({ total: 0, average: 0 });
  });
  it("exige uma sessão para solicitar exclusão", () => {
    expect(reviewDeleteInput.safeParse({ action: "delete", id: "00000000-0000-4000-8000-000000000000" }).success).toBe(false);
  });
});

describe("Cartão lateral", () => {
  it("faz apenas meia volta entre as bordas", () => {
    expect(cardState(0).rotation).toBe(0);
    expect(cardState(0.5).rotation).toBe(90);
    expect(cardState(1).rotation).toBe(180);
    expect(cardState(2).rotation).toBe(180);
  });
  it("fica menor durante a travessia", () => {
    expect(cardState(0).scale).toBe(1);
    expect(cardState(0.5).scale).toBeCloseTo(0.6);
    expect(cardState(1).scale).toBeCloseTo(1);
  });
});