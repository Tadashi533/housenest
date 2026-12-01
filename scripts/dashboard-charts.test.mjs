import assert from "node:assert/strict";
import test from "node:test";
import { chartAxis, chartCount, enquiryRows, enquiryTypes, percentage, plotX, tickIndices, trafficRows } from "../src/lib/dashboard-charts.mjs";

test("recent traffic fills the plot instead of being compressed by untracked history", () => {
    const rows = Array.from({ length: 30 }, (_, index) => ({ date: `2026-11-${String(index + 1).padStart(2, "0")}`, visitors: index >= 28 ? 1 : 0, views: index >= 28 ? 2 : 0 }));
    const data = trafficRows(rows, 30, "2026-11-29");
    assert.equal(data.length, 2);
    assert.equal(plotX(0, data.length, 38, 624), 38);
    assert.equal(plotX(1, data.length, 38, 624), 624);
    assert.equal(trafficRows(rows, 7, "2026-11-01").length, 7);
    assert.equal(trafficRows(rows, 30, "2026-12-01").length, 0);
});

test("one recorded day is centered and small datasets never duplicate date labels", () => {
    assert.equal(plotX(0, 1, 38, 624), 331);
    assert.deepEqual(tickIndices(0, 640), []);
    assert.deepEqual(tickIndices(1, 640), [0]);
    assert.deepEqual(tickIndices(2, 640), [0, 1]);
    assert.deepEqual(tickIndices(30, 238), [0, 29]);
    assert.equal(tickIndices(30, 1000).length, 6);
});

test("rental-only and partial monthly records produce correct totals", () => {
    const [rental, mixed] = enquiryRows([{ month: "2026-10", rental: "3" }, { month: "2026-11", rental: 2, viewing: "4", purchase: "1" }]);
    assert.equal(rental.total, 3);
    assert.equal(rental.contact, 0);
    assert.equal(mixed.total, 7);
    assert.equal(mixed.valuation, 0);
    assert.ok(enquiryTypes.some((type) => type.key === "rental"));
    assert.deepEqual(enquiryRows(null), []);
});

test("zero and large series use finite nonnegative integer axes", () => {
    for (const maximum of [0, 1, 3, 5, 37, 650, 1000, 10000000]) {
        const axis = chartAxis([0, maximum]);
        assert.ok(Number.isFinite(axis.maximum) && axis.maximum >= maximum);
        assert.equal(axis.ticks[0], 0);
        assert.equal(axis.ticks.at(-1), axis.maximum);
        assert.ok(axis.ticks.every((tick) => Number.isInteger(tick) && tick >= 0));
    }
});

test("invalid or string counts cannot create NaN geometry or overflowing progress bars", () => {
    assert.equal(chartCount("4"), 4);
    for (const invalid of [null, undefined, NaN, Infinity, -10, "invalid"]) assert.equal(chartCount(invalid), 0);
    assert.equal(percentage("4", 8), 50);
    assert.equal(percentage(10, 2), 100);
    assert.equal(percentage(10, 0), 0);
    const [row] = trafficRows([{ date: "2026-11-06", visitors: "2", views: "invalid" }]);
    assert.deepEqual(row, { date: "2026-11-06", visitors: 2, views: 0 });
});
