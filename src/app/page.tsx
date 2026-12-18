import { App } from "@/components/App";
import { getWidgetData } from "@/composition/getWidgetData";
import { ErrorPage } from "@/components/ErrorPage";
import { connection } from "next/server";
import { NextPage } from "next/types"

interface Props {
  searchParams?: Promise<{
    p?: string;
  }>;
}

const Page: NextPage<Props> = async (props: Props) => {
  await connection(); // Ensure the connection is established before proceeding.
  const pic = (await props.searchParams)?.p || null;

  const widgetData = await getWidgetData(pic);

  // Show an error screen if there was a problem.
  if (widgetData instanceof Error) {
    return <ErrorPage data={{ message: `We're having trouble right now.` }} />;
  }

  return <App data={widgetData} />;
}
export default Page;

export const instant = false