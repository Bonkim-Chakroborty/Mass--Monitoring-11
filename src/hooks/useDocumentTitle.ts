import { useEffect } from 'react';

export function useDocumentTitle(pageTitle: string, appBrand: string) {
  useEffect(() => {
    document.title = pageTitle ? `${pageTitle} · ${appBrand}` : appBrand;
  }, [pageTitle, appBrand]);
}
