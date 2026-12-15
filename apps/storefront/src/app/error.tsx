'use client';
import Screen from '@palnadu/storefront-features/screens/error';
export default function Page({ reset }: { reset: () => void }) {
  return (
    <Screen
      reset={reset}
      message="An unexpected error occurred while loading this page. Our engineering team has been alerted."
    />
  );
}
