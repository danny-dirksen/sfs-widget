import { App } from "@/components/App";
import { getWidgetData } from "@/composition/getWidgetData";
import { connection } from 'next/server'

interface Props {
  searchParams?: {
    p?: string;
  };
}

export default async function Page(props: Props) {
  await connection();

  const pic = props.searchParams?.p || null;

  const widgetData = await getWidgetData(pic);

  // Show an error screen if there was a problem.
  if (widgetData instanceof Error) {
    return <ErrorScreen />;
  }

  return <App data={widgetData} />;
}


function ErrorScreen() {
  return (
    <div className="h-full text-center flex flex-col justify-center">
      <div>
        {`We're having trouble right now. Please try again later.`}
        <br />
        For now, you can check out{" "}
        <a className="underline" href="https://songsforsaplings.com">
          our website
        </a>{" "}
        to find resources.
      </div>
    </div>
  );
}