import {
  publishSheets as publishSheetsService,
  type PublishSheetsResult,
} from "@/services/publishSheets";
import { revalidatePersistentData } from "./cachedData";
import { publishSheets } from "./publishSheets";

jest.mock("@/repositories/getPersistentData", () => ({
  fileCache: {},
  readSheetData: jest.fn(),
}));
jest.mock("./cachedData", () => ({ revalidatePersistentData: jest.fn() }));
jest.mock("@/services/publishSheets", () => ({ publishSheets: jest.fn() }));

const mockedService = jest.mocked(publishSheetsService);
const mockedRevalidate = jest.mocked(revalidatePersistentData);

describe("publishSheets composition", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("revalidates derived caches after a successful publish", async () => {
    mockedService.mockResolvedValue({ status: "published" });

    await expect(publishSheets()).resolves.toEqual({ status: "published" });
    expect(mockedRevalidate).toHaveBeenCalledTimes(1);
  });

  it.each<PublishSheetsResult>([
    { status: "reload-error" },
    { status: "throttled", dailyLimit: 5 },
  ])("does not revalidate when the result is $status", async (result) => {
    mockedService.mockResolvedValue(result);

    await expect(publishSheets()).resolves.toEqual(result);
    expect(mockedRevalidate).not.toHaveBeenCalled();
  });
});
