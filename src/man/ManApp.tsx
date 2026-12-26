import { useCallback } from 'react';
import { resumeData, resumeSummary } from '../data/resumeData';
import type { ResumeProfile } from '../data/profileData';
import { exportPdf } from '../exportPdf';

function manName(profile?: ResumeProfile) {
  return profile ? profile.name.toUpperCase() : 'CURRICULUM VITAE';
}

function commandName(profile?: ResumeProfile) {
  if (!profile) return 'cv';
  return profile.name.split(' ')[0].toLowerCase();
}

function ManApp({ profile }: { profile?: ResumeProfile }) {
  // Uses the browser's own print-to-PDF pipeline so the exported file contains
  // real, selectable text. Canvas-based exporters (html2pdf/html2canvas) emit a
  // rasterized image, which applicant tracking systems parse as a blank page.
  const exportPDF = useCallback(() => {
    exportPdf(profile);
  }, [profile]);

  const header = `${manName(profile)}(7)`;
  const cmd = commandName(profile);
  const displayName = profile?.name ?? 'Curriculum Vitae';

  return (
    <>
      <div className="toolbar no-print" role="navigation" aria-label="Resume actions">
        <a className="toolbar-link" href={`${import.meta.env.BASE_URL}`}>
          ← Classic CV
        </a>
        <a className="toolbar-link" href={`${import.meta.env.BASE_URL}windows/`}>
          Windows CV
        </a>
        <a className="toolbar-link" href={`${import.meta.env.BASE_URL}doom/`}>
          Doom CV
        </a>
        <button
          type="button"
          onClick={exportPDF}
          className="toolbar-btn"
          aria-label="Export resume as PDF"
        >
          PDF
        </button>
        {profile?.googleDocsUrl && (
          <a
            href={profile.googleDocsUrl}
            className="toolbar-btn"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open resume in Google Docs (opens in a new tab)"
          >
            Google Docs
          </a>
        )}
        {profile ? (
          <a className="toolbar-link" href={`${import.meta.env.BASE_URL}anonymous/`}>
            Anonymous CV
          </a>
        ) : (
          <a className="toolbar-link" href={`${import.meta.env.BASE_URL}man/`}>
            Named CV
          </a>
        )}
      </div>

      <main className="man-page" id="top">
        <pre className="man-header" aria-hidden="true">
          <span>{header}</span>
          <span>{header}</span>
        </pre>

        <section aria-labelledby="name-heading">
          <h1 id="name-heading">NAME</h1>
          <p className="subtext">
            {displayName} - {resumeData.title}
          </p>
        </section>

        <section aria-labelledby="synopsis-heading">
          <h1 id="synopsis-heading">SYNOPSIS</h1>
          <p className="subtext">
            <b>{cmd}</b> [OPTIONS] COMMAND [ARG...]
          </p>
        </section>

        <section aria-labelledby="description-heading">
          <h1 id="description-heading">DESCRIPTION</h1>
          {resumeSummary(Boolean(profile)).map((para, i) => (
            <p key={i} className="subtext">
              {para}
            </p>
          ))}
        </section>

        <section aria-labelledby="history-heading">
          <h1 id="history-heading">HISTORY</h1>
          {resumeData.experience.map((exp, i) => (
            <article key={i} className="history-entry">
              <p className="subtext bottomcut">
                {'  '}*{' '}
                {exp.url ? (
                  <a href={exp.url} target="_blank" rel="noopener noreferrer">
                    {exp.company}
                  </a>
                ) : (
                  exp.company
                )}
                {exp.totalDuration ? ` (${exp.totalDuration})` : ''}
              </p>
              {exp.roles.map((role, j) => (
                <div key={j}>
                  <p className="doublesubtext">
                    - {role.title}, {role.period}
                    {role.location ? ` — ${role.location}` : ''}
                  </p>
                  <div className="triplesubtext">
                    {role.highlights.map((h, k) => (
                      <p key={k}>* {h}</p>
                    ))}
                    {role.stack && <p>Stack: {role.stack}</p>}
                  </div>
                </div>
              ))}
            </article>
          ))}
        </section>

        <section aria-labelledby="options-heading">
          <h1 id="options-heading">OPTIONS</h1>
          {resumeData.skills.map((group, i) => {
            const flag = `--${group.category
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/-+$/, '')}`;
            return (
              <div key={i}>
                <p className="subtext">{'  '}{flag}</p>
                <p className="doublesubtext">
                  {'  '}* {group.skills.join(', ')}
                </p>
              </div>
            );
          })}
        </section>

        <section aria-labelledby="files-heading">
          <h1 id="files-heading">FILES</h1>
          <p className="subtext bottomcut">{'  '}* Formal education</p>
          <p className="doublesubtext">
            - {resumeData.education.institution}, {resumeData.education.period}
            <br />
            {'  '}{resumeData.education.degree}
          </p>
          <p className="subtext bottomcut">{'  '}* Languages</p>
          <p className="doublesubtext">
            {resumeData.languages.map((lang, i) => (
              <span key={i}>
                - {lang.name}: {lang.level}
                <br />
              </span>
            ))}
          </p>
        </section>

        {profile && (
          <section aria-labelledby="recommendations-heading">
            <h1 id="recommendations-heading">RECOMMENDATIONS</h1>
            <p className="subtext">
              LinkedIn recommendations from colleagues.{' '}
              <a href={resumeData.recommendationsSource} target="_blank" rel="noopener noreferrer">
                {resumeData.recommendationsSource.replace(/^https?:\/\/(www\.)?/, '')}
              </a>
            </p>
            {resumeData.recommendations.map((item) => (
              <article key={item.name} className="history-entry">
                <p className="subtext bottomcut">
                  {'  '}*{' '}
                  <a href={item.linkedin} target="_blank" rel="noopener noreferrer">
                    {item.name}
                  </a>
                  {`, ${item.date}`}
                </p>
                <p className="doublesubtext">
                  - {item.title}
                  <br />
                  {'  '}
                  {item.relationship}
                </p>
                <div className="triplesubtext">
                  {item.paragraphs.map((para) => (
                    <p key={para}>{para}</p>
                  ))}
                </div>
              </article>
            ))}
          </section>
        )}

        <section aria-labelledby="author-heading">
          <h1 id="author-heading">AUTHOR</h1>
          {profile ? (
            <>
              <p className="subtext bottomcut">{'  '}* Contact</p>
              <table className="man-table">
                <tbody>
                  <tr>
                    <td>* Email</td>
                    <td>
                      <a href={`mailto:${profile.contact.email}`}>{profile.contact.email}</a>
                    </td>
                  </tr>
                  <tr>
                    <td>* Location</td>
                    <td>{profile.location}</td>
                  </tr>
                  <tr>
                    <td>* LinkedIn</td>
                    <td>
                      <a href={profile.contact.linkedin} target="_blank" rel="noopener noreferrer">
                        {profile.contact.linkedin.replace(/^https?:\/\/(www\.)?/, '')}
                      </a>
                    </td>
                  </tr>
                  <tr>
                    <td>* GitHub</td>
                    <td>
                      <a href={profile.contact.github} target="_blank" rel="noopener noreferrer">
                        {profile.contact.github.replace(/^https?:\/\//, '')}
                      </a>
                    </td>
                  </tr>
                  <tr>
                    <td>* Telegram</td>
                    <td>
                      <a href={profile.contact.telegram} target="_blank" rel="noopener noreferrer">
                        {profile.contact.telegram.replace(/^https?:\/\//, '')}
                      </a>
                    </td>
                  </tr>
                </tbody>
              </table>
            </>
          ) : (
            <p className="subtext">Contact available on request.</p>
          )}
        </section>

        <pre className="man-footer" aria-hidden="true">
          <span>{header}</span>
          <span>{header}</span>
        </pre>
      </main>
    </>
  );
}

export default ManApp;
