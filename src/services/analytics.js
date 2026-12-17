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
    const [vacanciesRes, modulesRes, skillsRes, proposalsRes] = await Promise.all([
      supabase.from('vacancies').select('*').order('created_at', { ascending: false }),
      supabase.from('modules').select('*').order('code', { ascending: true }),
      supabase.from('skills').select('*').order('id', { ascending: true }),
      supabase.from('module_proposals').select('*').order('id', { ascending: false }),
    ]);

    const rawSkills = !skillsRes.error && Array.isArray(skillsRes.data) ? skillsRes.data : [];

    const vacancies =
      !vacanciesRes.error && Array.isArray(vacanciesRes.data) && vacanciesRes.data.length > 0
        ? vacanciesRes.data
            .filter((v) => !v.is_duplicate_of)
            .map((v) => {
              const reqText = (v.requirements_text || '').toLowerCase();
              const matchedSkills = rawSkills
                .filter((s) => {
                  const candidates = [s.canonical_name, ...(s.synonyms_list || [])];
                  return candidates.some((term) => reqText.includes(term.toLowerCase()));
                })
                .map((s) => s.canonical_name);
              return {
                id: v.id,
                company: v.company_name,
                title: v.title,
                source: v.source,
                url: v.url,
                requirements: v.requirements_text,
                isDuplicateOf: v.is_duplicate_of,
                isDemo: v.is_demo,
                skills: matchedSkills,
              };
            })
        : localVacancies;

    const moduleIdToCode = new Map();
    if (!modulesRes.error && Array.isArray(modulesRes.data)) {
      modulesRes.data.forEach((m) => moduleIdToCode.set(m.id, m.code));
    }

    const modules =
      !modulesRes.error && Array.isArray(modulesRes.data) && modulesRes.data.length > 0
        ? modulesRes.data.map((m) => {
            const moduleSkills = rawSkills.filter((s) => s.covered_module_id === m.id);
            const coveredSkills = moduleSkills
              .filter((s) => s.coverage_status === 'covered')
              .map((s) => s.canonical_name);
            const hasGap = moduleSkills.some((s) => s.coverage_status !== 'covered');
            return {
              code: m.code,
              titleRu: m.name,
              titleKk: m.name,
              hoursTotal: m.hours,
              learningOutcomes: m.learning_outcomes,
              coveredSkills,
              status: hasGap ? 'update_required' : 'covered',
            };
          })
        : INITIAL_MODULES;

    const skillIdToName = new Map();
    rawSkills.forEach((s) => skillIdToName.set(s.id, s.canonical_name));

    const proposals =
      !proposalsRes.error && Array.isArray(proposalsRes.data) && proposalsRes.data.length > 0
        ? proposalsRes.data.map((p) => ({
            id: p.id,
            moduleCode: moduleIdToCode.get(p.module_id) || 'ПМ 03',
            skillName: skillIdToName.get(p.skill_id) || 'Диагностика промышленных контроллеров (ПЛК / PLC)',
            recommendedHours: p.added_hours,
            proposalText: p.proposed_addition,
            assessmentTask: p.assessment_task,
            evaluationCriteria: p.evaluation_criteria,
            status: 'draft',
          }))
        : INITIAL_UPDATE_PROPOSALS;

    return {
      vacancies,
      modules,
      proposals,
      dataSource:
        !vacanciesRes.error && Array.isArray(vacanciesRes.data) && vacanciesRes.data.length > 0
          ? 'supabase'
          : 'local',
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
          company_name: cleanRecord.company,
          title: cleanRecord.title,
          source: cleanRecord.source,
          url: cleanRecord.url,
          requirements_text: cleanRecord.requirements,
          is_demo: false,
        },
      ])
      .select()
      .single();

    if (!error && data) {
      return {
        record: {
          ...cleanRecord,
          id: data.id,
        },
        persistedToDb: true,
      };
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
