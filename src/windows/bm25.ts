import { resumeData } from '../data/resumeData';
import { GAP_SKILLS, SKILL_ALIASES } from './deskData';

export interface ResumeFact {
  id: string;
  company: string;
  role: string;
  period: string;
  text: string;
}

export interface MatchResult {
  score: number;
  recognizedSkills: string[];
  matchedSkills: string[];
  missingSkills: string[];
  rankedFacts: Array<ResumeFact & { score: number }>;
  rankedCompanies: Array<{ company: string; score: number }>;
}

const STOP = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'your', 'you',
  'our', 'are', 'was', 'were', 'will', 'have', 'has', 'had', 'not', 'but',
  'all', 'any', 'can', 'able', 'using', 'used', 'use', 'via', 'per', 'job',
  'role', 'team', 'work', 'working', 'experience', 'years', 'year', 'plus',
  'looking', 'need', 'needed', 'must', 'should', 'required', 'requirements',
  'about', 'their', 'them', 'they', 'who', 'what', 'when', 'where', 'how',
  'и', 'в', 'на', 'с', 'по', 'для', 'от', 'из', 'как', 'что', 'это', 'или', 'при', 'не', 'мы', 'вы',
]);

const K1 = 1.2;
const B = 0.75;

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}+.#]+/gu, ' ')
    .split(/\s+/)
    .map((token) => token.trim())
    .filter((token) => token.length > 1 && !STOP.has(token));
}

export function collectFacts(): ResumeFact[] {
  const facts: ResumeFact[] = [];
  resumeData.experience.forEach((entry, companyIndex) => {
    entry.roles.forEach((role, roleIndex) => {
      role.highlights.forEach((text, highlightIndex) => {
        facts.push({
          id: `${companyIndex}-${roleIndex}-${highlightIndex}`,
          company: entry.company,
          role: role.title,
          period: role.period,
          text,
        });
      });
    });
  });
  resumeData.summary.forEach((text, index) => {
    facts.push({
      id: `summary-${index}`,
      company: 'Summary',
      role: resumeData.title,
      period: '',
      text,
    });
  });
  return facts;
}

function termFreq(tokens: string[]): Map<string, number> {
  const freq = new Map<string, number>();
  for (const token of tokens) freq.set(token, (freq.get(token) ?? 0) + 1);
  return freq;
}

function expandQuery(tokens: string[]): string[] {
  const extra: string[] = [];
  for (const [canonical, aliases] of Object.entries(SKILL_ALIASES)) {
    if (tokens.some((token) => aliases.includes(token) || token === canonical.replace('.', ''))) {
      extra.push(...aliases, canonical.replace('.', ''));
    }
  }
  return [...new Set([...tokens, ...extra])];
}

function aliasHit(haystack: string, alias: string): boolean {
  const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![\\p{L}\\p{N}+#])${escaped}(?![\\p{L}\\p{N}+#])`, 'u').test(haystack);
}

function skillAliases(skill: string): string[] {
  const key = skill.toLowerCase();
  const compact = key.replace(/[^\p{L}\p{N}+.#]+/gu, ' ').trim();
  const first = compact.split(' ')[0] ?? compact;
  return [...new Set([...(SKILL_ALIASES[key] ?? []), ...(SKILL_ALIASES[first] ?? []), key, compact])].filter(
    (alias) => alias.length > 1 && alias !== 'go',
  );
}

function goMentioned(vacancy: string): boolean {
  return /\bgolang\b/i.test(vacancy) || /\bGo\b/.test(vacancy) || /\bgo\s+(developer|backend|engineer|services|lang)\b/i.test(vacancy);
}

function recognizedSkills(vacancy: string): string[] {
  const lower = vacancy.toLowerCase();
  const found: string[] = [];
  for (const group of resumeData.skills) {
    for (const skill of group.skills) {
      if (skill === 'Go' ? goMentioned(vacancy) : skillAliases(skill).some((alias) => aliasHit(lower, alias))) found.push(skill);
    }
  }
  if (/\bsolana\b/i.test(vacancy)) found.push('Solana');
  for (const [skill, aliases] of Object.entries(GAP_SKILLS)) {
    if (aliases.some((alias) => aliasHit(lower, alias))) found.push(skill);
  }
  return [...new Set(found)];
}

function skillPresentInCorpus(skill: string, corpus: string): boolean {
  if (skill === 'Go') return /\bgolang\b/i.test(corpus) || /\bgo\b/i.test(corpus);
  const gap = GAP_SKILLS[skill];
  if (gap) return gap.some((alias) => aliasHit(corpus, alias));
  return skillAliases(skill).some((alias) => aliasHit(corpus, alias));
}

export function analyzeVacancy(vacancy: string, facts = collectFacts()): MatchResult {
  const query = expandQuery(tokenize(vacancy));
  const docs = facts.map((fact) => tokenize(`${fact.company} ${fact.role} ${fact.text}`));
  const avgdl = docs.reduce((sum, doc) => sum + doc.length, 0) / Math.max(docs.length, 1);
  const df = new Map<string, number>();
  for (const doc of docs) {
    for (const term of new Set(doc)) df.set(term, (df.get(term) ?? 0) + 1);
  }
  const N = docs.length;

  const rankedFacts = facts
    .map((fact, index) => {
      const doc = docs[index];
      const tf = termFreq(doc);
      let score = 0;
      for (const term of query) {
        const freq = tf.get(term) ?? 0;
        if (!freq) continue;
        const n = df.get(term) ?? 0;
        const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
        const denom = freq + K1 * (1 - B + B * (doc.length / Math.max(avgdl, 1)));
        score += idf * ((freq * (K1 + 1)) / denom);
      }
      return { ...fact, score };
    })
    .sort((a, b) => b.score - a.score);

  const companyScores = new Map<string, number>();
  for (const fact of rankedFacts) {
    if (fact.company === 'Summary') continue;
    companyScores.set(fact.company, (companyScores.get(fact.company) ?? 0) + Math.max(fact.score, 0));
  }
  const rankedCompanies = [...companyScores.entries()]
    .map(([company, score]) => ({ company, score }))
    .sort((a, b) => b.score - a.score);

  const recognized = recognizedSkills(vacancy);
  const corpus = `${resumeData.summary.join(' ')} ${resumeData.skills
    .flatMap((group) => group.skills)
    .join(' ')} ${facts.map((fact) => fact.text).join(' ')}`.toLowerCase();
  const matchedSkills = recognized.filter((skill) => skillPresentInCorpus(skill, corpus));
  const missingSkills = recognized.filter((skill) => !matchedSkills.includes(skill));

  const skillScore = recognized.length ? matchedSkills.length / recognized.length : 0;
  const topFacts = rankedFacts.filter((fact) => fact.score > 0).slice(0, 3);
  const topFact = topFacts.length
    ? topFacts.reduce((sum, fact, index) => sum + fact.score / (index + 1), 0) / topFacts.reduce((sum, _, index) => sum + 1 / (index + 1), 0)
    : 0;
  const factScore = query.length ? Math.min(1, topFact / 4) : 0;
  const score = Math.round(Math.max(0, Math.min(100, (skillScore * 0.7 + factScore * 0.3) * 100)));

  return {
    score: vacancy.trim() ? score : 0,
    recognizedSkills: recognized,
    matchedSkills,
    missingSkills,
    rankedFacts,
    rankedCompanies,
  };
}

export interface TailoredResume {
  summary: string[];
  companies: Array<{
    company: string;
    url?: string;
    roles: Array<{
      title: string;
      period: string;
      highlights: string[];
    }>;
  }>;
  skills: string[];
}

export function tailorResume(match: MatchResult, tailored: boolean): TailoredResume {
  const allSkills = resumeData.skills.flatMap((group) => group.skills);
  if (!tailored) {
    return {
      summary: resumeData.summary,
      companies: resumeData.experience.map((entry) => ({
        company: entry.company,
        url: entry.url,
        roles: entry.roles.map((role) => ({
          title: role.title,
          period: role.period,
          highlights: role.highlights,
        })),
      })),
      skills: allSkills,
    };
  }

  const selectedIds = new Set(
    match.rankedFacts.filter((fact) => fact.company !== 'Summary' && fact.score > 0).slice(0, 10).map((fact) => fact.id),
  );
  const companies = resumeData.experience
    .map((entry, companyIndex) => {
      const roles = entry.roles
        .map((role, roleIndex) => {
          const highlights = role.highlights.filter((_, highlightIndex) =>
            selectedIds.has(`${companyIndex}-${roleIndex}-${highlightIndex}`),
          );
          return { title: role.title, period: role.period, highlights };
        })
        .filter((role) => role.highlights.length > 0);
      return { company: entry.company, url: entry.url, roles };
    })
    .filter((entry) => entry.roles.length > 0)
    .slice(0, 5);

  if (companies.length === 0) {
    return tailorResume(match, false);
  }

  const skills = match.matchedSkills.length
    ? [...new Set([...match.matchedSkills, ...allSkills.slice(0, 8)])]
    : allSkills;

  return {
    summary: resumeData.summary,
    companies,
    skills,
  };
}
