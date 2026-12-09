import { resumeData } from './data/resumeData';
import type { ResumeProfile } from './data/profileData';

/** Browser print → PDF. Document title becomes the suggested filename. */
export function exportPdf(profile?: ResumeProfile) {
  const name = profile?.name ?? 'Curriculum Vitae';
  const previousTitle = document.title;
  document.title = `${name} - ${resumeData.title}`;
  const restore = () => {
    document.title = previousTitle;
    window.removeEventListener('afterprint', restore);
  };
  window.addEventListener('afterprint', restore);
  window.print();
}
