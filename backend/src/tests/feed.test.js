const { computeFeedScore } = require("../services/feedService");

test("ranking feed premia qualita e penalizza confusione/pubblicita", () => {
  const good = computeFeedScore({
    completion_rate: 0.9,
    save_rate: 0.4,
    clear_feedback_rate: 0.7,
    useful_feedback_rate: 0.6,
    source_quality_score: 0.9,
    skip_rate: 0.05,
    confused_feedback_rate: 0.02,
    advertising_score: 0
  });
  const weak = computeFeedScore({
    completion_rate: 0.3,
    save_rate: 0.02,
    clear_feedback_rate: 0.1,
    useful_feedback_rate: 0.1,
    source_quality_score: 0.1,
    skip_rate: 0.7,
    confused_feedback_rate: 0.6,
    advertising_score: 0.8
  });
  expect(good).toBeGreaterThan(weak);
});
