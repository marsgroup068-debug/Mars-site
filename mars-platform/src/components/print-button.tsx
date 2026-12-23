"use client";
/** The browser's own print dialog saves the deck as a PDF, one slide per page. */
export const PrintButton = () => <p className="save"><button type="button" className="btn quiet" onClick={() => window.print()}>نزّلها PDF</button><small>هتفتح نافذة الطباعة، اختار منها &quot;حفظ كـ PDF&quot;.</small></p>;
