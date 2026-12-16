import { describe, expect, it } from "vitest";
import { ROTA, baseCell, isWeekend } from "./rota";

// The landing page states the hours and the spread as claims about fairness. Nothing else
// checks that they match `assign`, so a data edit could silently make the page lie.

const cases = [
	...ROTA.solutions.map((s, i) => [`solution ${i + 1}`, s] as const),
	["unfair", ROTA.unfair] as const,
];

describe("ROTA data invariants", () => {
	it.each(cases)("%s: hours, spread and constraints agree with assign", (_name, s) => {
		expect(s.assign).toHaveLength(ROTA.days);
		const hours = ROTA.docs.map(() => 0);
		s.assign.forEach((doctor, day) => {
			const doc = ROTA.docs[doctor];
			expect([...doc.GO, ...doc.ZD, ...doc.X]).not.toContain(day + 1);
			hours[doctor] += ROTA.long[day] ? 24 : 16;
		});
		expect(hours).toEqual(s.hours);
		expect(s.spread).toBe(Math.max(...hours) - Math.min(...hours));
	});

	it("the fair solutions are all fair and the unfair example is not", () => {
		ROTA.solutions.forEach((s) => expect(s.spread).toBe(16));
		expect(ROTA.unfair.spread).toBe(72);
	});
});

describe("baseCell (shared by the server-rendered grid and the client animation)", () => {
	it("1 Aug 2026 is a Saturday: weekend days are 0, 1, 7, 8…", () => {
		expect([0, 1, 2, 6, 7, 8, 9].map(isWeekend)).toEqual([true, true, false, false, true, true, false]);
	});

	it("applies GO > / > ZD > weekend > empty", () => {
		// D1: leave 1–14, other duty 15–16
		expect(baseCell(0, 0)).toEqual({ cls: "go", text: "GO" }); // leave beats weekend
		expect(baseCell(0, 14)).toEqual({ cls: "zd", text: "ZD" });
		// D3: unavailable 1–9
		expect(baseCell(2, 0)).toEqual({ cls: "x", text: "/" });
		// D2: no constraint on day 1 (weekend) and day 3 (weekday)
		expect(baseCell(1, 0)).toEqual({ cls: "we", text: "" });
		expect(baseCell(1, 2)).toEqual({ cls: "", text: "" });
	});
});
