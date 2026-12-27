import { ErrorScreen } from "@/app/_components/ui/error-screen";

/** layout がヘッダーとフッターを付けるため、枠つきの app/not-found.tsx は使わない */
export default function NotFound() {
  return <ErrorScreen title="Not Found" />;
}
