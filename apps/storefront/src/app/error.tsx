'use client';
import Screen from '@palnadu/storefront-features/screens/error';
export default function Page({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <Screen
      error={error}
      reset={reset}
      message="An unexpected error occurred while loading this page."
    />
  );
}
