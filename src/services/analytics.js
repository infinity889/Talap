import {
  INITIAL_MENTOR_REVIEWS,
  INITIAL_MODULES,
  INITIAL_MODULE_PROPOSALS,
  INITIAL_SKILLS,
  INITIAL_SKILL_EVIDENCE,
  INITIAL_VACANCIES,
} from '../data/mockData';
import { isSupabaseConfigured, supabase } from './supabase';

function buildFallbackPayload() {
  return {
    modules: INITIAL_MODULES,
    vacancies: INITIAL_VACANCIES,
    mentorReviews: INITIAL_MENTOR_REVIEWS,
    skills: INITIAL_SKILLS,
    skillEvidence: INITIAL_SKILL_EVIDENCE,
    proposals: INITIAL_MODULE_PROPOSALS,
    dataSource: 'mock',
  };
}

export async function fetchPortalData() {
  if (!isSupabaseConfigured || !supabase) {
    return buildFallbackPayload();
  }

  try {
    const [
      modulesRes,
      vacanciesRes,
      reviewsRes,
      skillsRes,
      evidenceRes,
      proposalsRes,
    ] = await Promise.all([
      supabase.from('modules').select('*').order('code', { ascending: true }),
      supabase.from('vacancies').select('*').order('id', { ascending: true }),
      supabase.from('mentor_reviews').select('*').order('id', { ascending: true }),
      supabase.from('skills').select('*').order('id', { ascending: true }),
      supabase.from('skill_evidence').select('*').order('id', { ascending: true }),
      supabase.from('module_proposals').select('*').order('id', { ascending: true }),
    ]);

    const hasError =
      modulesRes.error ||
      vacanciesRes.error ||
      reviewsRes.error ||
      skillsRes.error ||
      evidenceRes.error ||
      proposalsRes.error;

    if (hasError) {
      return buildFallbackPayload();
    }

    const hasCoreData =
      Array.isArray(modulesRes.data) &&
      modulesRes.data.length > 0 &&
      Array.isArray(vacanciesRes.data) &&
      vacanciesRes.data.length > 0 &&
      Array.isArray(skillsRes.data) &&
      skillsRes.data.length > 0;

    if (!hasCoreData) {
      return buildFallbackPayload();
    }

    return {
      modules: modulesRes.data,
      vacancies: vacanciesRes.data,
      mentorReviews: reviewsRes.data || [],
      skills: skillsRes.data,
      skillEvidence: evidenceRes.data || [],
      proposals: proposalsRes.data || [],
      dataSource: 'supabase',
    };
  } catch {
    return buildFallbackPayload();
  }
}

function normalizeText(value) {
  return (value || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function normalizeUrl(value) {
  return (value || '').trim().toLowerCase().replace(/\/+$/, '');
}

function areTitlesSimilar(a, b) {
  const normA = normalizeText(a);
  const normB = normalizeText(b);
  if (!normA || !normB) return false;
  if (normA === normB || normA.includes(normB) || normB.includes(normA)) {
    return true;
  }
  const tokensA = new Set(normA.split(' ').filter((w) => w.length > 2));
  const tokensB = new Set(normB.split(' ').filter((w) => w.length > 2));
  if (tokensA.size === 0 || tokensB.size === 0) return false;
  let overlap = 0;
  tokensA.forEach((t) => {
    if (tokensB.has(t)) overlap += 1;
  });
  const minSize = Math.min(tokensA.size, tokensB.size);
  return overlap / minSize >= 0.6;
}

export function findDuplicateVacancy(vacancies, { company, title, url }) {
  const normCompany = normalizeText(company);
  const normUrl = normalizeUrl(url);

  for (const vac of vacancies) {
    const existingCompany = normalizeText(vac.company_name);
    const existingUrl = normalizeUrl(vac.url);

    if (normUrl && existingUrl && normUrl === existingUrl) {
      return vac.is_duplicate_of || vac.id;
    }

    if (
      normCompany &&
      existingCompany === normCompany &&
      areTitlesSimilar(title, vac.title)
    ) {
      return vac.is_duplicate_of || vac.id;
    }
  }

  return null;
}

export async function createVacancyRecord(payload, existingVacancies = []) {
  let pool = existingVacancies;

  if (isSupabaseConfigured && supabase) {
    const { data: remoteRows, error: fetchError } = await supabase
      .from('vacancies')
      .select('id, company_name, title, url, is_duplicate_of');
    if (!fetchError && Array.isArray(remoteRows) && remoteRows.length > 0) {
      pool = remoteRows;
    }
  }

  const duplicateOfId = findDuplicateVacancy(pool, {
    company: payload.company,
    title: payload.title,
    url: payload.url,
  });

  const cleanRecord = {
    id: Date.now(),
    company_name: payload.company.trim(),
    title: payload.title.trim(),
    source: payload.source.trim() || 'enbek.kz',
    url: payload.url.trim() || 'https://www.enbek.kz/',
    requirements_text: payload.requirements.trim(),
    is_duplicate_of: duplicateOfId,
    is_demo: false,
  };

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('vacancies')
      .insert([
        {
          company_name: cleanRecord.company_name,
          title: cleanRecord.title,
          source: cleanRecord.source,
          url: cleanRecord.url,
          requirements_text: cleanRecord.requirements_text,
          is_duplicate_of: duplicateOfId,
          is_demo: false,
        },
      ])
      .select()
      .single();

    if (!error && data) {
      return {
        record: data,
        persistedToDb: true,
        isDuplicate: Boolean(duplicateOfId),
      };
    }
  }

  return {
    record: cleanRecord,
    persistedToDb: false,
    isDuplicate: Boolean(duplicateOfId),
  };
}

function matchesSkillTerms(text, skill) {
  const haystack = (text || '').toLowerCase();
  if (!haystack) return false;
  const terms = [skill.canonical_name, ...(skill.synonyms_list || [])];
  return terms.some((term) => term && haystack.includes(term.toLowerCase()));
}

export function buildAnalyticsState({
  modules,
  vacancies,
  mentorReviews,
  skills,
  skillEvidence,
  proposals,
}) {
  const moduleById = new Map(modules.map((m) => [m.id, m]));
  const vacancyById = new Map(vacancies.map((v) => [v.id, v]));
  const reviewById = new Map(mentorReviews.map((r) => [r.id, r]));

  const primaryVacancies = vacancies.filter(
    (v) => v.is_duplicate_of === null || v.is_duplicate_of === undefined
  );
  const duplicateVacancies = vacancies.filter(
    (v) => v.is_duplicate_of !== null && v.is_duplicate_of !== undefined
  );

  const uniqueEmployerSet = new Set(
    primaryVacancies.map((v) => (v.company_name || '').trim()).filter(Boolean)
  );

  const evidenceBySkillId = new Map();
  skillEvidence.forEach((ev) => {
    const bucket = evidenceBySkillId.get(ev.skill_id) || {
      vacancies: [],
      mentorReviews: [],
    };
    if (ev.source_type === 'vacancy') {
      const vac = vacancyById.get(ev.source_id);
      bucket.vacancies.push({
        id: ev.id,
        excerpt: ev.excerpt,
        companyName: vac ? vac.company_name : 'Работодатель Атырауской области',
        title: vac ? vac.title : '',
        source: vac ? vac.source : 'enbek.kz',
        url: vac ? vac.url : '#',
        isDemo: vac ? Boolean(vac.is_demo) : false,
      });
    } else if (ev.source_type === 'mentor_review') {
      const rev = reviewById.get(ev.source_id);
      bucket.mentorReviews.push({
        id: ev.id,
        excerpt: ev.excerpt,
        companyName: rev ? rev.company_name : 'База практики',
        studentRole: rev ? rev.student_role : 'Практикант',
        isDemo: rev ? Boolean(rev.is_demo) : true,
      });
    }
    evidenceBySkillId.set(ev.skill_id, bucket);
  });

  const enrichedSkills = skills.map((skill) => {
    const mod = moduleById.get(skill.covered_module_id) || null;
    const grouped = evidenceBySkillId.get(skill.id) || {
      vacancies: [],
      mentorReviews: [],
    };

    const matchedPrimaryEmployers = new Set(
      grouped.vacancies.map((v) => v.companyName).filter(Boolean)
    );
    primaryVacancies.forEach((vac) => {
      if (matchesSkillTerms(vac.requirements_text, skill)) {
        matchedPrimaryEmployers.add(vac.company_name);
      }
    });

    const excludedDuplicatesCount = duplicateVacancies.filter((vac) =>
      matchesSkillTerms(vac.requirements_text, skill)
    ).length;

    return {
      ...skill,
      moduleCode: mod ? mod.code : '-',
      moduleName: mod ? mod.name : '-',
      uniqueEmployersCount: matchedPrimaryEmployers.size,
      excludedDuplicatesCount,
      vacancyEvidence: grouped.vacancies,
      mentorEvidence: grouped.mentorReviews,
      proposal: proposals.find((p) => p.skill_id === skill.id) || null,
    };
  });

  const statusOrder = { missing: 0, partial: 1, covered: 2 };
  const sortedSkills = [...enrichedSkills].sort((a, b) => {
    const orderDiff =
      (statusOrder[a.coverage_status] ?? 3) -
      (statusOrder[b.coverage_status] ?? 3);
    if (orderDiff !== 0) return orderDiff;
    return b.uniqueEmployersCount - a.uniqueEmployersCount;
  });

  const topDeficitSkills = sortedSkills
    .filter((s) => s.coverage_status !== 'covered')
    .slice(0, 4);

  const deficitSkillsCount = enrichedSkills.filter(
    (s) => s.coverage_status === 'missing' || s.coverage_status === 'partial'
  ).length;

  return {
    metrics: {
      totalAnnouncements: vacancies.length,
      uniqueEmployers: uniqueEmployerSet.size,
      filteredDuplicates: duplicateVacancies.length,
      deficitSkillsCount,
    },
    skills: sortedSkills,
    topDeficitSkills,
    evidenceBySkillId,
    moduleById,
    proposals,
    modules,
  };
}
