import React from 'react';
import { HttpErrorPage } from '@palnadu/ui/http-error-page';

export default function AdminSegmentNotFound() {
  return (
    <HttpErrorPage
      status={404}
      variant="admin"
      title="Admin Page Not Found"
      message="The administrative module or resource you requested does not exist or has been moved."
      homeHref="/admin"
      homeLabel="Return to Dashboard"
      embedded
    />
  );
}
