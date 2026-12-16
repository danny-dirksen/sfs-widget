import type { Content } from "@/models/content";
import { logger } from "@/utils/varUtils";
import { requestDownload } from "./requestDownload";

const request = {
  firstName: "Ada",
  lastName: "Lovelace",
  email: "ada@example.com",
  languageId: "en",
  resourceId: "album",
};

const content: Content = {
  channels: [],
  languages: [],
  resources: [],
  resourceTranslations: [
    {
      languageId: "en",
      resourceId: "album",
      line1: "Songs for Saplings",
      line2: "Album",
      info: null,
    },
  ],
  links: [
    {
      languageId: "en",
      resourceId: "album",
      channelId: "download",
      url: "https://example.com/download",
    },
  ],
};

function createDeps(data: Content | Error = content) {
  return {
    getContent: async () => data,
    sendDownloadLink: jest.fn(async () => true),
  };
}

describe("requestDownload", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("returns a content error without attempting delivery", async () => {
    const deps = createDeps(new Error("Content unavailable"));

    await expect(requestDownload(request, deps)).resolves.toBe("content-error");
    expect(deps.sendDownloadLink).not.toHaveBeenCalled();
  });

  it("skips delivery when the requested translation is missing", async () => {
    const deps = createDeps({ ...content, resourceTranslations: [] });

    await expect(requestDownload(request, deps)).resolves.toBe(
      "resource-not-found",
    );
    expect(deps.sendDownloadLink).not.toHaveBeenCalled();
  });

  it("skips delivery when the download link is missing", async () => {
    const deps = createDeps({ ...content, links: [] });

    await expect(requestDownload(request, deps)).resolves.toBe("link-not-found");
    expect(deps.sendDownloadLink).not.toHaveBeenCalled();
  });

  it("reports unsuccessful email delivery", async () => {
    const deps = createDeps();
    deps.sendDownloadLink.mockResolvedValue(false);

    await expect(requestDownload(request, deps)).resolves.toBe("email-error");
  });

  it("logs delivery exceptions and reports an email error", async () => {
    const deps = createDeps();
    const error = new Error("Delivery failed");
    const logError = jest.spyOn(logger, "error").mockReturnThis();
    deps.sendDownloadLink.mockRejectedValue(error);

    await expect(requestDownload(request, deps)).resolves.toBe("email-error");
    expect(logError).toHaveBeenCalledWith("Error sending mail:", error);
  });

  it("sends the resolved download details", async () => {
    const deps = createDeps();

    await expect(requestDownload(request, deps)).resolves.toBe("sent");
    expect(deps.sendDownloadLink).toHaveBeenCalledWith({
      firstName: "Ada",
      lastName: "Lovelace",
      email: "ada@example.com",
      resourceName: "Songs for Saplings - Album",
      downloadUrl: "https://example.com/download",
    });
  });
});
