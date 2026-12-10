import { PortfolioData, ExperienceItem, EducationItem, SkillGroup } from '../types/portfolio';

/**
 * Deterministically parses pasted plain-text CV / Resume content into PortfolioData,
 * preserving fallback values for any sections not explicitly found in the pasted text.
 */
export function parseRawCvText(rawText: string, current: PortfolioData): PortfolioData {
  const trimmed = rawText.trim();
  if (!trimmed) return current;

  // Support direct JSON import if the user pasted or uploaded exported JSON
  if (trimmed.startsWith('{')) {
    try {
      const parsedJson = JSON.parse(trimmed);
      if (parsedJson && typeof parsedJson === 'object' && parsedJson.profile) {
        return {
          ...current,
          ...parsedJson,
          profile: { ...current.profile, ...parsedJson.profile },
        };
      }
    } catch {
      // Fall through to plain-text CV parsing
    }
  }

  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const next: PortfolioData = structuredClone(current);

  // Extract email, phone, URLs
  const emailMatch = trimmed.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  if (emailMatch) next.profile.email = emailMatch[0];

  const phoneMatch = trimmed.match(/(\+?\d[\d\s\-()]{7,18}\d)/);
  if (phoneMatch) next.profile.phone = phoneMatch[0].trim();

  const linkedinMatch = trimmed.match(/https?:\/\/(?:www\.)?linkedin\.com\/[^\s,)]+/i);
  if (linkedinMatch) next.profile.linkedin = linkedinMatch[0];

  const githubMatch = trimmed.match(/https?:\/\/(?:www\.)?github\.com\/[^\s,)]+/i);
  if (githubMatch) next.profile.github = githubMatch[0];

  // First non-contact line is typically the candidate's name
  const firstLine = lines.find(
    (l) => !l.includes('@') && !/^https?:\/\//i.test(l) && l.length >= 2 && l.length <= 60
  );
  if (firstLine) {
    next.profile.name = firstLine.replace(/^(name|cv|resume)\s*[:\-]\s*/i, '').trim();
  }

  // Second candidate line often holds the title / role
  const secondIdx = firstLine ? lines.indexOf(firstLine) + 1 : 1;
  if (lines[secondIdx] && !lines[secondIdx].includes('@') && lines[secondIdx].length <= 90) {
    const candidateRole = lines[secondIdx];
    if (!/^(summary|profile|objective|experience|education|skills)/i.test(candidateRole)) {
      next.profile.role = candidateRole;
    }
  }

  // Split text into named sections
  const sectionPattern =
    /^(summary|professional summary|profile|about|objective|experience|work experience|employment|projects|selected projects|skills|technical skills|core competencies|education|academic|certifications?|licenses?)\s*[:\-]?$/i;

  const sections: Record<string, string[]> = { header: [] };
  let activeSection = 'header';

  for (const line of lines) {
    const cleanHeading = line.replace(/[:\-_]+$/, '').trim();
    if (sectionPattern.test(cleanHeading)) {
      const normalized = cleanHeading.toLowerCase();
      if (/(summary|profile|about|objective)/.test(normalized)) activeSection = 'summary';
      else if (/(experience|work|employment)/.test(normalized)) activeSection = 'experience';
      else if (/project/.test(normalized)) activeSection = 'projects';
      else if (/(skill|competenc)/.test(normalized)) activeSection = 'skills';
      else if (/(education|academic)/.test(normalized)) activeSection = 'education';
      else if (/(certif|license)/.test(normalized)) activeSection = 'certifications';
      if (!sections[activeSection]) sections[activeSection] = [];
    } else {
      if (!sections[activeSection]) sections[activeSection] = [];
      sections[activeSection].push(line);
    }
  }

  // Summary / Bio
  if (sections.summary?.length) {
    const bioText = sections.summary.join(' ').trim();
    if (bioText.length > 20) {
      next.profile.bio = bioText;
      next.profile.headline = bioText.split(/(?<=[.!?])\s+/)[0] || next.profile.headline;
    }
  }

  // Skills parsing
  if (sections.skills?.length) {
    const parsedGroups: SkillGroup[] = [];
    const looseTokens: string[] = [];

    sections.skills.forEach((line, idx) => {
      const colonIdx = line.indexOf(':');
      if (colonIdx > 1 && colonIdx < 35) {
        const category = line.slice(0, colonIdx).replace(/^[-•*]\s*/, '').trim();
        const items = line
          .slice(colonIdx + 1)
          .split(/[,|•/]+/)
          .map((s) => s.trim())
          .filter(Boolean);
        if (items.length) {
          parsedGroups.push({ id: `sk-parsed-${idx}`, category, items });
        }
      } else {
        const items = line
          .replace(/^[-•*]\s*/, '')
          .split(/[,|•/]+/)
          .map((s) => s.trim())
          .filter((s) => s.length > 0 && s.length < 40);
        looseTokens.push(...items);
      }
    });

    if (parsedGroups.length > 0) {
      next.skills = parsedGroups;
    } else if (looseTokens.length > 0) {
      next.skills = [
        {
          id: 'sk-parsed-core',
          category: 'Core Skills & Technologies',
          items: Array.from(new Set(looseTokens)),
        },
      ];
    }
  }

  // Experience parsing
  if (sections.experience?.length) {
    const entries: ExperienceItem[] = [];
    let currentExp: ExperienceItem | null = null;
    const dateRegex = /((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+)?\d{4}\s*[–—\-to]+\s*(?:Present|Current|Now|(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+)?\d{4})/i;

    for (const line of sections.experience) {
      const isBullet = /^[-•*▪]\s+/.test(line);
      const hasDate = dateRegex.test(line);

      if (!isBullet && (hasDate || line.includes('|') || line.includes(' at ') || line.includes(' — '))) {
        if (currentExp) entries.push(currentExp);
        const dateMatch = line.match(dateRegex);
        const period = dateMatch ? dateMatch[0] : 'Recent';
        const withoutDate = dateMatch ? line.replace(dateMatch[0], '').replace(/[|()[\]]/g, ' ').trim() : line;
        const parts = withoutDate.split(/\s*(?:\|| at |—|–|-)\s*/).filter(Boolean);

        currentExp = {
          id: `exp-parsed-${entries.length + 1}`,
          role: parts[0] || withoutDate || 'Role',
          company: parts[1] || 'Organization',
          location: parts[2] || next.profile.location,
          period,
          employmentType: 'Full-Time',
          summary: '',
          highlights: [],
        };
      } else if (currentExp) {
        const cleanLine = line.replace(/^[-•*▪]\s+/, '').trim();
        if (isBullet) {
          currentExp.highlights.push(cleanLine);
        } else if (!currentExp.summary) {
          currentExp.summary = cleanLine;
        } else {
          currentExp.highlights.push(cleanLine);
        }
      }
    }
    if (currentExp) entries.push(currentExp);
    if (entries.length > 0) {
      next.experience = entries;
    }
  }

  // Education parsing
  if (sections.education?.length) {
    const eduEntries: EducationItem[] = [];
    const yearRegex = /\d{4}(?:\s*[–—\-]\s*(?:\d{4}|Present))?/i;

    sections.education.forEach((line, idx) => {
      const clean = line.replace(/^[-•*]\s*/, '').trim();
      if (clean.length < 4) return;
      const yearMatch = clean.match(yearRegex);
      const period = yearMatch ? yearMatch[0] : '';
      const stripped = yearMatch ? clean.replace(yearMatch[0], '').trim() : clean;
      const parts = stripped.split(/\s*(?:\||,|—|–|-)\s*/).filter(Boolean);

      eduEntries.push({
        id: `edu-parsed-${idx}`,
        degree: parts[0] || stripped,
        institution: parts[1] || 'University / Institution',
        location: parts[2] || '',
        period: period || 'Completed',
      });
    });

    if (eduEntries.length > 0) {
      next.education = eduEntries;
    }
  }

  // Certifications parsing
  if (sections.certifications?.length) {
    next.certifications = sections.certifications.map((line, idx) => {
      const clean = line.replace(/^[-•*]\s*/, '').trim();
      const yearMatch = clean.match(/\b(19|20)\d{2}\b/);
      const parts = clean.replace(/\b(19|20)\d{2}\b/, '').split(/\s*(?:\||—|-)\s*/).filter(Boolean);
      return {
        id: `cert-parsed-${idx}`,
        title: parts[0] || clean,
        issuer: parts[1] || 'Certified Credential',
        year: yearMatch ? yearMatch[0] : 'Verified',
      };
    });
  }

  return next;
}
