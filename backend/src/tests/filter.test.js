const { checkAdvertising } = require("../filters/checkAdvertising");
const { checkExplanationQuality } = require("../filters/checkExplanationQuality");
const { checkOriginality } = require("../filters/checkOriginality");
const { checkSourceQuality } = require("../filters/checkSourceQuality");

test("duplicato file hash viene bloccato", async () => {
  const repository = { findVideoByHash: jest.fn().mockResolvedValue({ id: 1, title: "Spiego un duplicato" }) };
  const result = await checkOriginality({ fileHash: "abc", videoId: 2 }, repository);
  expect(result.originality_status).toBe("fail");
});

test("video senza titolo spiegazione va in review", () => {
  const result = checkExplanationQuality({ title: "La mia giornata", description_internal: "vlog random", category: "Altro" });
  expect(["review", "fail"]).toContain(result.explanation_status);
});

test("video con segnali pubblicitari viene bloccato o revisionato", () => {
  const result = checkAdvertising({ title: "Spiego il mio corso", description_internal: "compra con codice sconto" });
  expect(["review", "fail"]).toContain(result.advertising_status);
});

test("video senza fonte fallisce fonte", () => {
  const result = checkSourceQuality({ source_text: "", source_url: "" });
  expect(result.source_status).toBe("fail");
});
