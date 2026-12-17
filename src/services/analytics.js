import parsedVacancies from '../data/parsed_vacancies.json';
import {
  INITIAL_MODULES,
  INITIAL_UPDATE_PROPOSALS,
  INITIAL_VACANCIES,
  SKILL_MODULE_MAP,
} from '../data/mockData';
import { isSupabaseConfigured, supabase } from './supabase';

export async function fetchPortalData() {
  const localVacancies =
    Array.isArray(parsedVacancies) && parsedVacancies.length > 0
      ? parsedVacancies
      : INITIAL_VACANCIES;

  if (!isSupabaseConfigured || !supabase) {
    return {
      vacancies: localVacancies,
      modules: INITIAL_MODULES,
      proposals: INITIAL_UPDATE_PROPOSALS,
      dataSource: 'local',
    };
  }

  try {
    const [vacanciesRes, modulesRes, proposalsRes] = await Promise.all([
      supabase.from('vacancies').select('*').order('created_at', { ascending: false }),
      supabase.from('curriculum_modules').select('*').order('code', { ascending: true }),
      supabase.from('module_update_proposals').select('*').order('created_at', { ascending: false }),
    ]);

    const vacancies =
      !vacanciesRes.error && Array.isArray(vacanciesRes.data) && vacanciesRes.data.length > 0
        ? vacanciesRes.data
        : localVacancies;

    const modules =
      !modulesRes.error && Array.isArray(modulesRes.data) && modulesRes.data.length > 0
        ? modulesRes.data.map((m) => ({
            code: m.code,
            titleRu: m.title_ru,
            titleKk: m.title_kk,
            hoursTotal: m.hours_total,
            coveredSkills: m.covered_skills || [],
            status: m.status,
          }))
        : INITIAL_MODULES;

    const proposals =
      !proposalsRes.error && Array.isArray(proposalsRes.data) && proposalsRes.data.length > 0
        ? proposalsRes.data.map((p) => ({
            id: p.id,
            moduleCode: p.module_code,
            skillName: p.skill_name,
            recommendedHours: p.proposed_hours,
            proposalText: p.proposal_text,
            status: p.status,
          }))
        : INITIAL_UPDATE_PROPOSALS;

    return {
      vacancies,
      modules,
      proposals,
      dataSource: !vacanciesRes.error ? 'supabase' : 'local',
    };
  } catch {
    return {
      vacancies: localVacancies,
      modules: INITIAL_MODULES,
      proposals: INITIAL_UPDATE_PROPOSALS,
      dataSource: 'local',
    };
  }
}

export async function createVacancyRecord(payload) {
  const cleanRecord = {
    id: `vac-${Date.now()}`,
    company: payload.company.trim(),
    title: payload.title.trim(),
    source: payload.source.trim() || 'enbek.kz',
    url: payload.url.trim(),
    requirements: payload.requirements.trim(),
    skills: payload.skills,
  };

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('vacancies')
      .insert([
        {
          company: cleanRecord.company,
          title: cleanRecord.title,
          source: cleanRecord.source,
          url: cleanRecord.url,
          requirements: cleanRecord.requirements,
          skills: cleanRecord.skills,
        },
      ])
      .select()
      .single();

    if (!error && data) {
      return { record: data, persistedToDb: true };
    }
  }

  return { record: cleanRecord, persistedToDb: false };
}

export function analyzeSkillMatrix(vacancies, modules) {
  const coveredMap = new Map();
  modules.forEach((mod) => {
    (mod.coveredSkills || []).forEach((skill) => {
      coveredMap.set(skill.toLowerCase(), mod.code);
    });
  });

  const frequencyMap = new Map();
  vacancies.forEach((vacancy) => {
    const list = Array.isArray(vacancy.skills) ? vacancy.skills : [];
    list.forEach((rawSkill) => {
      const normalized = rawSkill.trim();
      if (!normalized) return;
      const key = normalized.toLowerCase();
      const existing = frequencyMap.get(key) || {
        name: normalized,
        count: 0,
        sources: new Set(),
      };
      existing.count += 1;
      if (vacancy.source) {
        existing.sources.add(vacancy.source);
      }
      frequencyMap.set(key, existing);
    });
  });

  const totalVacancies = Math.max(vacancies.length, 1);

  const items = Array.from(frequencyMap.entries()).map(([key, entry]) => {
    const coveredModule = coveredMap.get(key) || null;
    const targetModule = coveredModule || SKILL_MODULE_MAP[entry.name] || 'ПМ 03';
    const demandPercent = Math.round((entry.count / totalVacancies) * 100);
    return {
      name: entry.name,
      count: entry.count,
      demandPercent,
      covered: Boolean(coveredModule),
      moduleCode: targetModule,
      sources: Array.from(entry.sources),
    };
  });

  items.sort((a, b) => {
    if (a.covered !== b.covered) return a.covered ? 1 : -1;
    return b.count - a.count;
  });

  const totalSkills = items.length;
  const coveredCount = items.filter((i) => i.covered).length;
  const deficitCount = totalSkills - coveredCount;
  const coverageRate = totalSkills > 0 ? Math.round((coveredCount / totalSkills) * 100) : 0;

  return {
    items,
    summary: {
      totalVacancies: vacancies.length,
      totalSkills,
      coveredCount,
      deficitCount,
      coverageRate,
    },
  };
}
