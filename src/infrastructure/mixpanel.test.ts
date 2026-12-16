jest.mock("mixpanel", () => ({
  __esModule: true, // Allows reliably overriding default exports.
  default: {
    init: jest.fn(() => ({
      track: jest.fn(),
    })),
  },
}));

it("tracks the event with the supplied user ID overriding any property value", () => {
  const originalToken = process.env.NEXT_PUBLIC_MIXPANEL_KEY_PROD;
  process.env.NEXT_PUBLIC_MIXPANEL_KEY_PROD = "test-token";

  let trackAnalyticsEvent!: typeof import("./mixpanel").trackAnalyticsEvent;
  let track!: jest.Mock;

  try {
    jest.isolateModules(() => {
      const mixpanelModule = require("./mixpanel");
      const mixpanelMock = jest.requireMock("mixpanel") as {
        default: { init: jest.Mock };
      };
      trackAnalyticsEvent = mixpanelModule.trackAnalyticsEvent;
      track = mixpanelMock.default.init.mock.results[0].value.track;
    });
  } finally {
    if (originalToken === undefined) {
      delete process.env.NEXT_PUBLIC_MIXPANEL_KEY_PROD;
    } else {
      process.env.NEXT_PUBLIC_MIXPANEL_KEY_PROD = originalToken;
    }
  }

  trackAnalyticsEvent({
    userId: "listener",
    eventName: "download",
    properties: { languageId: "en", distinct_id: "other" },
  });

  expect(track).toHaveBeenCalledWith("download", {
    languageId: "en",
    distinct_id: "listener",
  });
});
