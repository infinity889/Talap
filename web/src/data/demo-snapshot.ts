import type {
  CurriculumModule,
  EmployerRecord,
  ExcludedCaseNote,
  ModuleSkillMatch,
  ReviewRecord,
  SkillConcept,
  SkillEvidenceRecord,
  SkillRecommendation,
  TalapSnapshot,
  VacancyRecord
} from '../types/talap'

function span(text: string, quote: string): { quote: string; start: number; end: number } {
  const start = text.indexOf(quote)
  if (start === -1) {
    throw new Error(`Quote not found in source text: "${quote}"`)
  }
  return { quote, start, end: start + quote.length }
}

const employers: readonly EmployerRecord[] = [
  {
    employer_id: 'emp-iq',
    name: 'iQ-SOLUTIONS',
    aliases: [],
    defaultRole: 'unknown',
    roleNote: {
      ru: 'Публикация с агрегатора dreamjob.ru; отдельный реестр подтверждения роли отсутствует.',
      kk: 'dreamjob.ru агрегаторындағы жарияланым; рөлді растайтын бөлек тізілім жоқ.'
    }
  },
  {
    employer_id: 'emp-bol',
    name: 'Bolashak',
    aliases: [],
    defaultRole: 'agency',
    roleNote: {
      ru: 'Организация ведёт кадровый подбор; конечный наниматель не установлен.',
      kk: 'Ұйым кадр іріктеумен айналысады; түпкі жұмыс беруші расталмаған.'
    }
  },
  {
    employer_id: 'emp-umg',
    name: 'Филиал «Управление магистральных газопроводов «Атырау»',
    aliases: [],
    defaultRole: 'direct',
    roleNote: {
      ru: 'Прямая публикация производственного филиала на qsamruk.kz.',
      kk: 'Өндірістік филиалдың qsamruk.kz порталындағы тікелей жарияланымы.'
    }
  },
  {
    employer_id: 'emp-gpc',
    name: 'ТОО «GPC Investment»',
    aliases: [],
    defaultRole: 'direct',
    roleNote: {
      ru: 'Прямая публикация предприятия на qsamruk.kz.',
      kk: 'Кәсіпорынның qsamruk.kz порталындағы тікелей жарияланымы.'
    }
  },
  {
    employer_id: 'emp-kpi',
    name: 'ТОО «Kazakhstan Petrochemical Industries Inc.»',
    aliases: [],
    defaultRole: 'direct',
    roleNote: {
      ru: 'Прямая публикация нефтехимического предприятия на qsamruk.kz.',
      kk: 'Мұнай-химия кәсіпорнының qsamruk.kz порталындағы тікелей жарияланымы.'
    }
  },
  {
    employer_id: 'emp-emg',
    name: 'АО «Эмбамунайгаз»',
    aliases: [],
    defaultRole: 'direct',
    roleNote: {
      ru: 'Прямая публикация недропользователя на qsamruk.kz.',
      kk: 'Жер қойнауын пайдаланушының qsamruk.kz порталындағы тікелей жарияланымы.'
    }
  },
  {
    employer_id: 'emp-kus',
    name: 'ТОО «Karabatan Utility Solutions»',
    aliases: [],
    defaultRole: 'direct',
    roleNote: {
      ru: 'Прямая публикация предприятия на qsamruk.kz.',
      kk: 'Кәсіпорынның qsamruk.kz порталындағы тікелей жарияланымы.'
    }
  },
  {
    employer_id: 'emp-silleno',
    name: 'Силлено',
    aliases: [],
    defaultRole: 'unknown'
  },
  {
    employer_id: 'emp-cis',
    name: 'Caspian Integrated Services',
    aliases: [],
    defaultRole: 'unknown'
  },
  {
    employer_id: 'emp-sapsan',
    name: 'SAPSAN',
    aliases: [],
    defaultRole: 'unknown'
  },
  {
    employer_id: 'emp-sgs',
    name: 'Стамгазстрой',
    aliases: [],
    defaultRole: 'unknown'
  },
  {
    employer_id: 'emp-ists',
    name: 'Инженерные Сети ТС',
    aliases: [],
    defaultRole: 'unknown'
  }
]

const vacancies: readonly VacancyRecord[] = [
  {
    id: 'vac-001',
    origin: 'published',
    employer_id: 'emp-iq',
    employer: 'iQ-SOLUTIONS',
    title: 'Инженер КИПиА',
    region: 'Атырауская область',
    location: 'Айранколь, Жылыойский район',
    sourceUrl: 'https://dreamjob.ru/employers/217356/vakansii/136338855',
    publishedOn: '2026-08-18',
    capturedOn: '2026-12-17',
    status: 'archived',
    publisherRole: 'unknown',
    verifiedEmployerId: null,
    primaryId: 'vac-001',
    relevance: 'Диагностика средств автоматизации на месторождении.',
    text: 'Техническое обслуживание, диагностика, обеспечение надежной и безопасной эксплуатации систем АСУТП, ПЛК, SCADA и КИПиА.',
    fragments: [
      {
        id: 'frag-vac-001',
        quote:
          'Техническое обслуживание, диагностика, обеспечение надежной и безопасной эксплуатации систем АСУТП, ПЛК, SCADA и КИПиА.',
        start: 0,
        end: 119
      }
    ]
  },
  {
    id: 'vac-002',
    origin: 'published',
    employer_id: 'emp-bol',
    employer: 'Bolashak',
    title: 'Automation PLC Engineer',
    region: 'Атырауская область',
    location: 'Тенгиз',
    sourceUrl: 'https://bolashak.com/vacancies/5312?lang=en',
    publishedOn: null,
    capturedOn: '2026-12-17',
    status: 'archived',
    publisherRole: 'agency',
    verifiedEmployerId: null,
    primaryId: 'vac-002',
    relevance: 'Поиск неисправностей ПЛК на проекте TCO. Подбор ведёт Bolashak.',
    text: 'Program, troubleshoot, configure and upgrade Rockwell Automation Allen-Bradley, Siemens and HIMA PLC',
    fragments: [
      {
        id: 'frag-vac-002',
        quote:
          'Program, troubleshoot, configure and upgrade Rockwell Automation Allen-Bradley, Siemens and HIMA PLC',
        start: 0,
        end: 100
      }
    ]
  },
  {
    id: 'vac-003',
    origin: 'published',
    employer_id: 'emp-umg',
    employer: 'Филиал «Управление магистральных газопроводов «Атырау»',
    title: 'Приборист службы КИПиА Индерского ЛПУ филиала УМГ "Атырау"',
    region: 'Атырауская область',
    location: 'Индерборский',
    sourceUrl: 'https://qsamruk.kz/vacancy/45197',
    publishedOn: '2023-10-16',
    capturedOn: '2026-12-17',
    status: 'archived',
    publisherRole: 'direct',
    verifiedEmployerId: 'emp-umg',
    primaryId: 'vac-003',
    relevance: 'Настройка автоматики на магистральном газопроводе.',
    text: 'Проверка, обслуживание и настройка средств автоматики, смонтированных на обслуживаемых установках. Освоение и внедрение новых средств контроля и автоматического регулирования.',
    fragments: [
      {
        id: 'frag-vac-003',
        quote:
          'Проверка, обслуживание и настройка средств автоматики, смонтированных на обслуживаемых установках. Освоение и внедрение новых средств контроля и автоматического регулирования.',
        start: 0,
        end: 175
      }
    ]
  },
  {
    id: 'vac-004',
    origin: 'published',
    employer_id: 'emp-umg',
    employer: 'Филиал «Управление магистральных газопроводов «Атырау»',
    title: 'Приборист участка КИПиА ОПП "Тайман" филиала УМГ "Атырау"',
    region: 'Атырауская область',
    location: 'Макат, ОПП «Тайман»',
    sourceUrl: 'https://qsamruk.kz/vacancy/12709',
    publishedOn: '2022-02-16',
    capturedOn: '2026-12-17',
    status: 'archived',
    publisherRole: 'direct',
    verifiedEmployerId: 'emp-umg',
    primaryId: 'vac-004',
    relevance: 'Регулирование параметров газотранспортного оборудования.',
    text: 'Регулировка и наладка на процесс всех систем регуляторов на технологических установках, в насосных и компрессорных отделениях, трубопроводах. Корректировка показаний приборов в рабочих условиях.',
    fragments: [
      {
        id: 'frag-vac-004',
        quote:
          'Регулировка и наладка на процесс всех систем регуляторов на технологических установках, в насосных и компрессорных отделениях, трубопроводах. Корректировка показаний приборов в рабочих условиях.',
        start: 0,
        end: 194
      }
    ]
  },
  {
    id: 'vac-005',
    origin: 'published',
    employer_id: 'emp-umg',
    employer: 'Филиал «Управление магистральных газопроводов «Атырау»',
    title: 'Слесарь по КИПиА службы КИПиА Редутского ЛПУ филиала УМГ "Атырау"',
    region: 'Атырауская область',
    location: 'Талдыколь',
    sourceUrl: 'https://qsamruk.kz/vacancy/54549',
    publishedOn: '2024-03-19',
    capturedOn: '2026-12-17',
    status: 'archived',
    publisherRole: 'direct',
    verifiedEmployerId: 'emp-umg',
    primaryId: 'vac-005',
    relevance: 'Испытания приборов на объектах газотранспортной системы.',
    text: 'Составление и монтаж сложных схем соединений. Вычисление абсолютной и относительной погрешности при проверке и испытании приборов.',
    fragments: [
      {
        id: 'frag-vac-005',
        quote:
          'Составление и монтаж сложных схем соединений. Вычисление абсолютной и относительной погрешности при проверке и испытании приборов.',
        start: 0,
        end: 130
      }
    ]
  },
  {
    id: 'vac-006',
    origin: 'published',
    employer_id: 'emp-gpc',
    employer: 'ТОО «GPC Investment»',
    title: 'Инженера по контрольно-измерительным приборам и автоматике (КИПиА)',
    region: 'Атырауская область',
    location: 'УКПГ «Кашаган», ст. Искене',
    sourceUrl: 'https://qsamruk.kz/vacancy/99734',
    publishedOn: '2026-06-18',
    capturedOn: '2026-12-17',
    status: 'archived',
    publisherRole: 'direct',
    verifiedEmployerId: 'emp-gpc',
    primaryId: 'vac-006',
    relevance: 'Промышленные интерфейсы на площадке подготовки газа.',
    text: 'Промышленные протоколы: Знание принципов передачи данных по интерфейсам 4-20 мА, HART, Modbus, Profibus.',
    fragments: [
      {
        id: 'frag-vac-006',
        quote:
          'Промышленные протоколы: Знание принципов передачи данных по интерфейсам 4-20 мА, HART, Modbus, Profibus.',
        start: 0,
        end: 104
      }
    ]
  },
  {
    id: 'vac-007',
    origin: 'published',
    employer_id: 'emp-kpi',
    employer: 'ТОО «Kazakhstan Petrochemical Industries Inc.»',
    title: 'Инженер АСУТП Департамента технического сопровождения',
    region: 'Атырауская область',
    location: 'Атырау',
    sourceUrl: 'https://qsamruk.kz/vacancy/1827',
    publishedOn: '2020-03-05',
    capturedOn: '2026-12-17',
    status: 'archived',
    publisherRole: 'direct',
    verifiedEmployerId: 'emp-kpi',
    primaryId: 'vac-007',
    relevance: 'Устранение неполадок АСУ ТП в нефтехимии.',
    text: 'Оперативно корректировать неисправности или какие-либо нарушения каналов передачи информации, в техническом и программном обеспечении АСУ ТП.',
    fragments: [
      {
        id: 'frag-vac-007',
        quote:
          'Оперативно корректировать неисправности или какие-либо нарушения каналов передачи информации, в техническом и программном обеспечении АСУ ТП.',
        start: 0,
        end: 141
      }
    ]
  },
  {
    id: 'vac-008',
    origin: 'published',
    employer_id: 'emp-emg',
    employer: 'АО «Эмбамунайгаз»',
    title:
      'Инженер–проектировщик отдела проектно-сметных работ департамента капитального строительства АУП АО «Эмбамунайгаз»',
    region: 'Атырауская область',
    location: 'Атырау',
    sourceUrl: 'https://qsamruk.kz/vacancy/946',
    publishedOn: '2019-11-05',
    capturedOn: '2026-12-17',
    status: 'archived',
    publisherRole: 'direct',
    verifiedEmployerId: 'emp-emg',
    primaryId: 'vac-008',
    relevance: 'Проектирование автоматизации добычи нефти.',
    text: 'разработка и внедрение проектов АСУТП добычи и подготовки нефти на базе современных технических средств и метрологического обеспечения',
    fragments: [
      {
        id: 'frag-vac-008',
        quote:
          'разработка и внедрение проектов АСУТП добычи и подготовки нефти на базе современных технических средств и метрологического обеспечения',
        start: 0,
        end: 134
      }
    ]
  },
  {
    id: 'vac-009',
    origin: 'published',
    employer_id: 'emp-kus',
    employer: 'ТОО «Karabatan Utility Solutions»',
    title: 'Инженер АСУТП и КИПиА',
    region: 'Атырауская область',
    location: 'Атырау',
    sourceUrl: 'https://qsamruk.kz/vacancy/5814',
    publishedOn: '2021-04-02',
    capturedOn: '2026-12-17',
    status: 'archived',
    publisherRole: 'direct',
    verifiedEmployerId: 'emp-kus',
    primaryId: 'vac-009',
    relevance: 'Обслуживание КИПиА. В требованиях указан опыт в энергетике и нефтяных отраслях.',
    text: 'Навыки монтажа, пуско-наладки, настройки, калибровки и ремонта средств измерений, оборудования КИПиА и программно-технических комплексов АСУ ТП с применением тестовых приборов: HART-коммуникатор',
    fragments: [
      {
        id: 'frag-vac-009',
        quote:
          'Навыки монтажа, пуско-наладки, настройки, калибровки и ремонта средств измерений, оборудования КИПиА и программно-технических комплексов АСУ ТП с применением тестовых приборов: HART-коммуникатор',
        start: 0,
        end: 194
      }
    ]
  },
  {
    id: 'vac-010',
    origin: 'published',
    employer_id: 'emp-silleno',
    employer: 'Силлено',
    title: 'Координатор по ЭМР и КИПиА',
    region: 'Атырауская область',
    location: 'Атырау, Карабатан',
    sourceUrl: 'https://kz.joblum.com/job/koordinator-po-emr-i-kipia/2085768',
    publishedOn: '2026-12-07',
    capturedOn: '2026-12-17',
    status: 'active',
    publisherRole: 'unknown',
    verifiedEmployerId: null,
    primaryId: 'vac-010',
    relevance: 'Пусконаладка на газохимическом комплексе.',
    text: 'Участие в приемке, входном контроле, монтаже, наладке и пусконаладочных работах электрооборудования, систем управления, КИПиА и SCADA',
    fragments: [
      {
        id: 'frag-vac-010',
        quote:
          'Участие в приемке, входном контроле, монтаже, наладке и пусконаладочных работах электрооборудования, систем управления, КИПиА и SCADA',
        start: 0,
        end: 133
      }
    ]
  },
  {
    id: 'vac-011',
    origin: 'published',
    employer_id: 'emp-cis',
    employer: 'Caspian Integrated Services',
    title: 'Инженер-электронщик по системам управления (АСУ) оборудования ГРП',
    region: 'Атырауская область',
    location: 'Атырау',
    sourceUrl:
      'https://kz.joblum.com/job/inzener-elektronsik-po-sistemam-upravlenia-asu/2077244',
    publishedOn: '2026-11-26',
    capturedOn: '2026-12-17',
    status: 'active',
    publisherRole: 'unknown',
    verifiedEmployerId: null,
    primaryId: 'vac-011',
    relevance: 'Контроллеры и датчики оборудования гидроразрыва пласта.',
    text: 'Работа с контроллерами (ПЛК), датчиками давления, расхода, плотности и температуры, а также с исполнительными механизмами.',
    fragments: [
      {
        id: 'frag-vac-011',
        quote:
          'Работа с контроллерами (ПЛК), датчиками давления, расхода, плотности и температуры, а также с исполнительными механизмами.',
        start: 0,
        end: 122
      }
    ]
  },
  {
    id: 'vac-012',
    origin: 'published',
    employer_id: 'emp-sapsan',
    employer: 'SAPSAN',
    title: 'Инженер КИПиА',
    region: 'Атырауская область',
    location: 'Тенгиз',
    sourceUrl: 'https://kz.joblum.com/job/inzener-kipia/2018643',
    publishedOn: '2026-09-19',
    capturedOn: '2026-12-17',
    status: 'active',
    publisherRole: 'unknown',
    verifiedEmployerId: null,
    primaryId: 'vac-012',
    relevance: 'Обслуживание КИПиА. В условиях указана вахта на Тенгизе, в заголовке указан Актобе.',
    text: 'Предоставлять техническую поддержку, обеспечивать оптимальную работу оборудования и средств КИПиА по всему комплексу.',
    fragments: [
      {
        id: 'frag-vac-012',
        quote:
          'Предоставлять техническую поддержку, обеспечивать оптимальную работу оборудования и средств КИПиА по всему комплексу.',
        start: 0,
        end: 117
      }
    ]
  },
  {
    id: 'vac-013',
    origin: 'published',
    employer_id: 'emp-sgs',
    employer: 'Стамгазстрой',
    title: 'Engineer, Process Control/Automation-II - III (DCS Engineer)',
    region: 'Атырауская область',
    location: 'Тенгиз',
    sourceUrl: 'https://kz.joblum.com/job/engineer-process-control-automation-ii-iii/1963447',
    publishedOn: '2026-07-31',
    capturedOn: '2026-12-17',
    status: 'active',
    publisherRole: 'unknown',
    verifiedEmployerId: null,
    primaryId: 'vac-013',
    relevance: 'Обслуживание распределённых систем управления на Тенгизе.',
    text: 'Опыт работы с PLC, DCS, SCADA, таких производителей как Allen Bradley, Hima Sella, Honeywell',
    fragments: [
      {
        id: 'frag-vac-013',
        quote:
          'Опыт работы с PLC, DCS, SCADA, таких производителей как Allen Bradley, Hima Sella, Honeywell',
        start: 0,
        end: 92
      }
    ]
  },
  {
    id: 'vac-014',
    origin: 'published',
    employer_id: 'emp-ists',
    employer: 'Инженерные Сети ТС',
    title: 'Техник КИП и А/Электрик/Механик',
    region: 'Атырауская область',
    location: 'Тенгиз',
    sourceUrl: 'https://dreamjob.ru/employers/6125306/vakansii/140017539',
    publishedOn: '2026-12-01',
    capturedOn: '2026-12-17',
    status: 'active',
    publisherRole: 'unknown',
    verifiedEmployerId: null,
    primaryId: 'vac-014',
    relevance: 'Наладка оборудования на Тенгизе.',
    text: 'Монтаж/демонтаж, наладка КИПиА, электро и механического оборудования',
    fragments: [
      {
        id: 'frag-vac-014',
        quote: 'Монтаж/демонтаж, наладка КИПиА, электро и механического оборудования',
        start: 0,
        end: 68
      }
    ]
  },
  {
    id: 'vac-015',
    origin: 'published',
    employer_id: 'emp-bol',
    employer: 'Bolashak',
    title: 'Automation Control System Engineer',
    region: 'Атырауская область',
    location: 'Тенгиз',
    sourceUrl: 'https://www.bolashak.com/vacancies/6541?lang=en',
    publishedOn: null,
    capturedOn: '2026-12-17',
    status: 'archived',
    publisherRole: 'agency',
    verifiedEmployerId: null,
    primaryId: 'vac-015',
    relevance: 'Испытания и калибровка автоматических систем на Тенгизе.',
    text: 'Carries out checks, repairs and calibration of automatic systems and equipment, analysis and correction of system’s malfunctioning',
    fragments: [
      {
        id: 'frag-vac-015',
        quote:
          'Carries out checks, repairs and calibration of automatic systems and equipment, analysis and correction of system’s malfunctioning',
        start: 0,
        end: 130
      }
    ]
  },
  {
    id: 'vac-016',
    origin: 'published',
    employer_id: 'emp-bol',
    employer: 'Bolashak',
    title: 'Engineer, Process Control/Automation II-III (Instrument Engineer)',
    region: 'Атырауская область',
    location: 'Тенгиз',
    sourceUrl: 'https://www.bolashak.com/vacancies/6907?lang=en',
    publishedOn: null,
    capturedOn: '2026-12-17',
    status: 'archived',
    publisherRole: 'agency',
    verifiedEmployerId: null,
    primaryId: 'vac-016',
    relevance: 'Измерения технологических параметров на нефтепромысле.',
    text: 'High level expertise in Rosemount Smart Instrumentation, DVC Smart Positioners. High level of knowledge in Temperature, Pressure, Flow, Level measurement methods.',
    fragments: [
      {
        id: 'frag-vac-016',
        quote:
          'High level expertise in Rosemount Smart Instrumentation, DVC Smart Positioners. High level of knowledge in Temperature, Pressure, Flow, Level measurement methods.',
        start: 0,
        end: 162
      }
    ]
  },
  {
    id: 'vac-017',
    origin: 'published',
    employer_id: 'emp-bol',
    employer: 'Bolashak',
    title: 'Specialist, Maintenance Systems (AMS)',
    region: 'Атырауская область',
    location: 'Тенгиз',
    sourceUrl: 'https://www.bolashak.com/vacancies/8213?lang=en',
    publishedOn: null,
    capturedOn: '2026-12-17',
    status: 'archived',
    publisherRole: 'agency',
    verifiedEmployerId: null,
    primaryId: 'vac-017',
    relevance: 'Диагностика позиционеров клапанов на Тенгизе.',
    text: 'Performs configuration, setup, calibration, and diagnostics of digital positioners on control valves and emergency shutdown valves',
    fragments: [
      {
        id: 'frag-vac-017',
        quote:
          'Performs configuration, setup, calibration, and diagnostics of digital positioners on control valves and emergency shutdown valves',
        start: 0,
        end: 130
      }
    ]
  },
  {
    id: 'vac-018',
    origin: 'published',
    employer_id: 'emp-bol',
    employer: 'Bolashak',
    title: 'Инженер по анализаторам I/II категории',
    region: 'Атырауская область',
    location: 'Тенгиз',
    sourceUrl: 'https://www.bolashak.com/vacancies/7781',
    publishedOn: null,
    capturedOn: '2026-12-17',
    status: 'archived',
    publisherRole: 'agency',
    verifiedEmployerId: null,
    primaryId: 'vac-018',
    relevance: 'Контроль состояния анализаторов на Тенгизе.',
    text: 'Обязательно обладать навыками мониторинга технического состояния и безопасной эксплуатации поточных анализаторов качества и связанного оборудования, а также принимать меры по устранению неисправностей.',
    fragments: [
      {
        id: 'frag-vac-018',
        quote:
          'Обязательно обладать навыками мониторинга технического состояния и безопасной эксплуатации поточных анализаторов качества и связанного оборудования, а также принимать меры по устранению неисправностей.',
        start: 0,
        end: 201
      }
    ]
  },
  {
    id: 'vac-019',
    origin: 'published',
    employer_id: 'emp-kpi',
    employer: 'ТОО «Kazakhstan Petrochemical Industries Inc.»',
    title: 'Приборист КИП',
    region: 'Атырауская область',
    location: 'Атырау',
    sourceUrl: 'https://qsamruk.kz/vacancy/4901',
    publishedOn: '2021-02-02',
    capturedOn: '2026-12-17',
    status: 'archived',
    publisherRole: 'direct',
    verifiedEmployerId: 'emp-kpi',
    primaryId: 'vac-019',
    relevance: 'Калибровка приборов на нефтехимическом предприятии.',
    text: 'Обеспечивать выполнение плановых заданий в установленные сроки, выполнение графиков и калибровки оборудования;',
    fragments: [
      {
        id: 'frag-vac-019',
        quote:
          'Обеспечивать выполнение плановых заданий в установленные сроки, выполнение графиков и калибровки оборудования;',
        start: 0,
        end: 110
      }
    ]
  },
  {
    id: 'vac-020',
    origin: 'published',
    employer_id: 'emp-emg',
    employer: 'АО «Эмбамунайгаз»',
    title: 'Инженер (АСУП) отдел автоматизации производства НГДУ «Жайыкмунайгаз» АО «Эмбамунайгаз»',
    region: 'Атырауская область',
    location: 'Атырау',
    sourceUrl: 'https://qsamruk.kz/vacancy/9072',
    publishedOn: '2021-10-11',
    capturedOn: '2026-12-17',
    status: 'archived',
    publisherRole: 'direct',
    verifiedEmployerId: 'emp-emg',
    primaryId: 'vac-020',
    relevance: 'Мониторинг систем автоматизации нефтепромысла.',
    text: 'Проведение мониторинга и анализа состояния систем АСУТП, ИСУП (далее - ИСУП) нефтепромысловой системы управления автоматики',
    fragments: [
      {
        id: 'frag-vac-020',
        quote:
          'Проведение мониторинга и анализа состояния систем АСУТП, ИСУП (далее - ИСУП) нефтепромысловой системы управления автоматики',
        start: 0,
        end: 123
      }
    ]
  }
]

const reviews: readonly ReviewRecord[] = [
  {
    id: 'review-1',
    origin: 'example',
    text: 'В отчёте о проверке прибора покажите расчёт абсолютной и относительной погрешностей.',
    fragments: [
      {
        id: 'frag-review-1',
        quote:
          'В отчёте о проверке прибора покажите расчёт абсолютной и относительной погрешностей.',
        start: 0,
        end: 84
      }
    ]
  },
  {
    id: 'review-2',
    origin: 'example',
    text: 'При разборе отказа на стенде обоснуйте результат диагностики ПЛК показаниями входов.',
    fragments: [
      {
        id: 'frag-review-2',
        quote:
          'При разборе отказа на стенде обоснуйте результат диагностики ПЛК показаниями входов.',
        start: 0,
        end: 84
      }
    ]
  },
  {
    id: 'review-3',
    origin: 'example',
    text: 'При проверке позиционера поясните, какие признаки указывают на неисправность клапана.',
    fragments: [
      {
        id: 'frag-review-3',
        quote:
          'При проверке позиционера поясните, какие признаки указывают на неисправность клапана.',
        start: 0,
        end: 85
      }
    ]
  }
]

const modules: readonly CurriculumModule[] = [
  {
    id: 'module-1',
    origin: 'example',
    title: 'Измерения в системах автоматизации',
    specialtyCode: '07140100',
    qualificationCode: '4S07140102',
    outcomes: [
      {
        id: 'outcome-1',
        text: 'Рассчитать абсолютную и относительную погрешности прибора по результатам поверки.',
        action: 'Рассчитать',
        object: 'Погрешность измерения',
        criterion:
          'Для каждой контрольной точки указаны обе погрешности, результаты совпадают с эталонным расчётом.'
      }
    ]
  },
  {
    id: 'module-2',
    origin: 'example',
    title: 'Промышленные контроллеры',
    specialtyCode: '07140100',
    qualificationCode: '4S07140102',
    outcomes: [
      {
        id: 'outcome-2',
        text: 'Сопоставить сигналы датчиков с входами ПЛК по схеме учебного стенда.',
        action: 'Сопоставить',
        object: 'Сигналы датчиков и адреса входов ПЛК',
        criterion: 'Каждому датчику поставлен в соответствие правильный адрес из таблицы входов.'
      }
    ]
  },
  {
    id: 'module-3',
    origin: 'example',
    title: 'Диспетчеризация и регистрация событий',
    specialtyCode: '07140100',
    qualificationCode: '4S07140102',
    outcomes: [
      {
        id: 'outcome-3',
        text: 'Восстановить последовательность событий по журналу SCADA.',
        action: 'Восстановить',
        object: 'Последовательность событий в SCADA',
        criterion:
          'В отчёте верно указаны источник первого сигнала, его время и порядок последующих событий.'
      }
    ]
  }
]

const concepts: readonly SkillConcept[] = [
  {
    conceptId: 'plc-diagnosis',
    canonicalLabel: 'Диагностика промышленных контроллеров (ПЛК)',
    labelKk: 'Өнеркәсіптік контроллерлерді (ПЛК) диагностикалау',
    category: { ru: 'Промышленные контроллеры', kk: 'Өнеркәсіптік контроллерлер' },
    summary: {
      ru: 'Поиск и локализация неисправностей ПЛК (Allen-Bradley, Siemens, HIMA и др.) по сигналам входов, индикации и диагностическим буферам.',
      kk: 'Кіріс сигналдары, индикация және диагностикалық буферлер арқылы ПЛК ақауларын іздеу және оқшаулау.'
    },
    dictionaryVersion: 'v1.0-demo'
  },
  {
    conceptId: 'automation-commissioning',
    canonicalLabel: 'Наладка и пусконаладка средств автоматики и КИПиА',
    labelKk: 'Автоматика және БӨАжА құралдарын баптау және іске қосу',
    category: { ru: 'Пусконаладка и КИПиА', kk: 'Іске қосу және БӨАжА' },
    summary: {
      ru: 'Монтаж, регулировка на процесс, проверка и пусконаладочные работы систем управления и приборов КИПиА.',
      kk: 'Басқару жүйелері мен БӨАжА аспаптарын монтаждау, процеске реттеу және іске қосу-баптау жұмыстары.'
    },
    dictionaryVersion: 'v1.0-demo'
  },
  {
    conceptId: 'instrumentation-calibration',
    canonicalLabel: 'Калибровка и поверка средств измерений и КИПиА',
    labelKk: 'Өлшеу құралдары мен БӨАжА калибрлеу және тексеру',
    category: { ru: 'Метрология и измерения', kk: 'Метрология және өлшеу' },
    summary: {
      ru: 'Вычисление погрешностей, плановая калибровка и проверка приборов с применением тестового оборудования (включая HART).',
      kk: 'Қателіктерді есептеу, жоспарлы калибрлеу және тест жабдықтарымен (HART қоса) аспаптарды тексеру.'
    },
    dictionaryVersion: 'v1.0-demo'
  },
  {
    conceptId: 'scada-asutp-troubleshooting',
    canonicalLabel: 'Мониторинг и устранение неисправностей АСУ ТП и SCADA',
    labelKk: 'АБЖ және SCADA ақауларын бақылау және жою',
    category: { ru: 'Диспетчеризация и АСУ ТП', kk: 'Диспетчерлеу және АБЖ' },
    summary: {
      ru: 'Анализ состояния АСУ ТП и SCADA, оперативная локализация сбоев каналов передачи данных и программно-технического комплекса.',
      kk: 'АБЖ және SCADA күйін талдау, деректер арналары мен бағдарламалық-техникалық кешен ақауларын жедел жою.'
    },
    dictionaryVersion: 'v1.0-demo'
  },
  {
    conceptId: 'valve-positioner-diagnostics',
    canonicalLabel: 'Диагностика и калибровка цифровых позиционеров клапанов',
    labelKk: 'Клапандардың цифрлық позиционерлерін диагностикалау және калибрлеу',
    category: { ru: 'Исполнительные механизмы', kk: 'Орындаушы механизмдер' },
    summary: {
      ru: 'Настройка, калибровка и диагностика цифровых позиционеров регулирующих и отсечных клапанов.',
      kk: 'Реттеуші және апаттық ажырату клапандарының цифрлық позиционерлерін баптау, калибрлеу және диагностикалау.'
    },
    dictionaryVersion: 'v1.0-demo'
  },
  {
    conceptId: 'industrial-protocols',
    canonicalLabel: 'Работа с промышленными интерфейсами (4–20 мА, HART, Modbus, Profibus)',
    labelKk: 'Өнеркәсіптік интерфейстермен жұмыс (4–20 мА, HART, Modbus, Profibus)',
    category: { ru: 'Промышленные сети', kk: 'Өнеркәсіптік желілер' },
    summary: {
      ru: 'Применение HART-коммуникатора и понимание принципов передачи данных по промышленным шинам и токовой петле.',
      kk: 'HART-коммуникаторды қолдану және өнеркәсіптік шиналар мен ток ілмегі арқылы деректер беру қағидаттары.'
    },
    dictionaryVersion: 'v1.0-demo'
  },
  {
    conceptId: 'plc-programming-config',
    canonicalLabel: 'Программирование и конфигурирование ПЛК',
    labelKk: 'ПЛК бағдарламалау және конфигурациялау',
    category: { ru: 'Промышленные контроллеры', kk: 'Өнеркәсіптік контроллерлер' },
    summary: {
      ru: 'Программирование, конфигурирование и обновление контроллеров Allen-Bradley, Siemens и HIMA.',
      kk: 'Allen-Bradley, Siemens және HIMA контроллерлерін бағдарламалау, конфигурациялау және жаңарту.'
    },
    dictionaryVersion: 'v1.0-demo'
  },
  {
    conceptId: 'kipia-support',
    canonicalLabel: 'Техническое сопровождение и эксплуатация КИПиА',
    labelKk: 'БӨАжА техникалық сүйемелдеу және пайдалану',
    category: { ru: 'Эксплуатация КИПиА', kk: 'БӨАжА пайдалану' },
    summary: {
      ru: 'Поддержка бесперебойной работы и внедрение технических средств КИПиА и АСУ ТП на производственных объектах.',
      kk: 'Өндірістік нысандарда БӨАжА және АБЖ техникалық құралдарының үздіксіз жұмысын қамтамасыз ету.'
    },
    dictionaryVersion: 'v1.0-demo'
  }
]

const vacById = new Map(vacancies.map((v) => [v.id, v]))
const revById = new Map(reviews.map((r) => [r.id, r]))
const conceptById = new Map(concepts.map((c) => [c.conceptId, c]))

function makeVacancyEvidence(params: {
  evidenceId: string
  sourceId: string
  quote: string
  language: SkillEvidenceRecord['language']
  kind: SkillEvidenceRecord['kind']
  action: string
  object: string
  qualifiers?: readonly string[]
  conceptId: string
  decision?: SkillEvidenceRecord['decision']
  reason?: string | null
}): SkillEvidenceRecord {
  const vac = vacById.get(params.sourceId)
  const concept = conceptById.get(params.conceptId)
  if (!vac) throw new Error(`Unknown vacancy ${params.sourceId}`)
  if (!concept) throw new Error(`Unknown concept ${params.conceptId}`)
  const loc = span(vac.text, params.quote)
  const frag = vac.fragments[0]
  return {
    evidenceId: params.evidenceId,
    sourceType: 'vacancy',
    sourceId: vac.id,
    fragmentId: frag ? frag.id : `frag-${vac.id}`,
    quote: loc.quote,
    start: loc.start,
    end: loc.end,
    language: params.language,
    kind: params.kind,
    action: params.action,
    object: params.object,
    qualifiers: params.qualifiers ?? [],
    conceptId: concept.conceptId,
    canonicalLabel: concept.canonicalLabel,
    dictionaryVersion: concept.dictionaryVersion,
    origin: vac.origin,
    sourceUrl: vac.sourceUrl,
    publishedOn: vac.publishedOn,
    capturedOn: vac.capturedOn,
    primaryId: vac.primaryId,
    employer_id: vac.employer_id,
    status: vac.status,
    publisherRole: vac.publisherRole,
    verifiedEmployerId: vac.verifiedEmployerId,
    decision: params.decision ?? 'accepted',
    reason: params.reason ?? null,
    extractionKey: `demo-v1:${vac.id}:${concept.conceptId}:${params.kind}`
  }
}

function makeReviewEvidence(params: {
  evidenceId: string
  sourceId: string
  quote: string
  action: string
  object: string
  conceptId: string
}): SkillEvidenceRecord {
  const rev = revById.get(params.sourceId)
  const concept = conceptById.get(params.conceptId)
  if (!rev) throw new Error(`Unknown review ${params.sourceId}`)
  if (!concept) throw new Error(`Unknown concept ${params.conceptId}`)
  const loc = span(rev.text, params.quote)
  const frag = rev.fragments[0]
  return {
    evidenceId: params.evidenceId,
    sourceType: 'review',
    sourceId: rev.id,
    fragmentId: frag ? frag.id : `frag-${rev.id}`,
    quote: loc.quote,
    start: loc.start,
    end: loc.end,
    language: 'ru',
    kind: 'action',
    action: params.action,
    object: params.object,
    qualifiers: [],
    conceptId: concept.conceptId,
    canonicalLabel: concept.canonicalLabel,
    dictionaryVersion: concept.dictionaryVersion,
    origin: rev.origin,
    sourceUrl: null,
    publishedOn: null,
    capturedOn: null,
    primaryId: null,
    employer_id: null,
    status: null,
    publisherRole: null,
    verifiedEmployerId: null,
    decision: 'accepted',
    reason: null,
    extractionKey: `demo-v1:${rev.id}:${concept.conceptId}`
  }
}

const evidence: readonly SkillEvidenceRecord[] = [
  // 1. Диагностика ПЛК (2 разных employer_id: emp-iq + emp-bol; плюс 2 mention-упоминания; плюс review-2 отдельно)
  makeVacancyEvidence({
    evidenceId: 'ev-vac-001-plc-diag',
    sourceId: 'vac-001',
    quote: 'диагностика, обеспечение надежной и безопасной эксплуатации систем АСУТП, ПЛК, SCADA и КИПиА',
    language: 'ru',
    kind: 'action',
    action: 'диагностика',
    object: 'системы ПЛК',
    qualifiers: ['АСУТП', 'SCADA', 'КИПиА'],
    conceptId: 'plc-diagnosis'
  }),
  makeVacancyEvidence({
    evidenceId: 'ev-vac-002-plc-diag',
    sourceId: 'vac-002',
    quote: 'troubleshoot, configure and upgrade Rockwell Automation Allen-Bradley, Siemens and HIMA PLC',
    language: 'en',
    kind: 'action',
    action: 'troubleshoot',
    object: 'PLC',
    qualifiers: ['Rockwell Automation Allen-Bradley', 'Siemens', 'HIMA'],
    conceptId: 'plc-diagnosis'
  }),
  makeVacancyEvidence({
    evidenceId: 'ev-vac-011-plc-mention',
    sourceId: 'vac-011',
    quote: 'Работа с контроллерами (ПЛК)',
    language: 'ru',
    kind: 'mention',
    action: '',
    object: 'контроллеры (ПЛК)',
    conceptId: 'plc-diagnosis'
  }),
  makeVacancyEvidence({
    evidenceId: 'ev-vac-013-plc-mention',
    sourceId: 'vac-013',
    quote: 'Опыт работы с PLC, DCS, SCADA, таких производителей как Allen Bradley, Hima Sella, Honeywell',
    language: 'mixed',
    kind: 'mention',
    action: '',
    object: 'PLC, DCS, SCADA',
    qualifiers: ['Allen Bradley', 'Hima Sella', 'Honeywell'],
    conceptId: 'plc-diagnosis'
  }),
  makeReviewEvidence({
    evidenceId: 'ev-rev-002-plc-diag',
    sourceId: 'review-2',
    quote: 'обоснуйте результат диагностики ПЛК показаниями входов',
    action: 'диагностика',
    object: 'ПЛК по показаниям входов',
    conceptId: 'plc-diagnosis'
  }),

  // 2. Программирование и конфигурирование ПЛК (отдельное действие из vac-002!)
  makeVacancyEvidence({
    evidenceId: 'ev-vac-002-plc-prog',
    sourceId: 'vac-002',
    quote: 'Program, troubleshoot, configure and upgrade Rockwell Automation Allen-Bradley, Siemens and HIMA PLC',
    language: 'en',
    kind: 'action',
    action: 'program / configure / upgrade',
    object: 'PLC',
    qualifiers: ['Allen-Bradley', 'Siemens', 'HIMA'],
    conceptId: 'plc-programming-config'
  }),

  // 3. Наладка и пусконаладка средств автоматики и КИПиА (4 employer_id, 5 вакансий!)
  makeVacancyEvidence({
    evidenceId: 'ev-vac-003-comm',
    sourceId: 'vac-003',
    quote: 'Проверка, обслуживание и настройка средств автоматики, смонтированных на обслуживаемых установках',
    language: 'ru',
    kind: 'action',
    action: 'проверка и настройка',
    object: 'средства автоматики',
    conceptId: 'automation-commissioning'
  }),
  makeVacancyEvidence({
    evidenceId: 'ev-vac-004-comm',
    sourceId: 'vac-004',
    quote: 'Регулировка и наладка на процесс всех систем регуляторов на технологических установках',
    language: 'ru',
    kind: 'action',
    action: 'регулировка и наладка',
    object: 'системы регуляторов',
    conceptId: 'automation-commissioning'
  }),
  makeVacancyEvidence({
    evidenceId: 'ev-vac-009-comm',
    sourceId: 'vac-009',
    quote: 'Навыки монтажа, пуско-наладки, настройки, калибровки и ремонта средств измерений, оборудования КИПиА',
    language: 'ru',
    kind: 'action',
    action: 'монтаж и пуско-наладка',
    object: 'оборудование КИПиА',
    conceptId: 'automation-commissioning'
  }),
  makeVacancyEvidence({
    evidenceId: 'ev-vac-010-comm',
    sourceId: 'vac-010',
    quote: 'монтаже, наладке и пусконаладочных работах электрооборудования, систем управления, КИПиА и SCADA',
    language: 'ru',
    kind: 'action',
    action: 'наладка и пусконаладочные работы',
    object: 'системы управления, КИПиА и SCADA',
    conceptId: 'automation-commissioning'
  }),
  makeVacancyEvidence({
    evidenceId: 'ev-vac-014-comm',
    sourceId: 'vac-014',
    quote: 'Монтаж/демонтаж, наладка КИПиА, электро и механического оборудования',
    language: 'ru',
    kind: 'action',
    action: 'монтаж и наладка',
    object: 'КИПиА',
    conceptId: 'automation-commissioning'
  }),

  // 4. Калибровка и поверка КИПиА (4 employer_id, 4 вакансии + review-1 отдельно)
  makeVacancyEvidence({
    evidenceId: 'ev-vac-005-cal',
    sourceId: 'vac-005',
    quote: 'Вычисление абсолютной и относительной погрешности при проверке и испытании приборов',
    language: 'ru',
    kind: 'action',
    action: 'вычисление погрешности и проверка',
    object: 'приборы КИПиА',
    conceptId: 'instrumentation-calibration'
  }),
  makeVacancyEvidence({
    evidenceId: 'ev-vac-009-cal',
    sourceId: 'vac-009',
    quote: 'настройки, калибровки и ремонта средств измерений, оборудования КИПиА',
    language: 'ru',
    kind: 'action',
    action: 'калибровка',
    object: 'средства измерений и КИПиА',
    qualifiers: ['HART-коммуникатор'],
    conceptId: 'instrumentation-calibration'
  }),
  makeVacancyEvidence({
    evidenceId: 'ev-vac-015-cal',
    sourceId: 'vac-015',
    quote: 'Carries out checks, repairs and calibration of automatic systems and equipment',
    language: 'en',
    kind: 'action',
    action: 'checks and calibration',
    object: 'automatic systems and equipment',
    conceptId: 'instrumentation-calibration'
  }),
  makeVacancyEvidence({
    evidenceId: 'ev-vac-019-cal',
    sourceId: 'vac-019',
    quote: 'выполнение графиков и калибровки оборудования',
    language: 'ru',
    kind: 'action',
    action: 'калибровка',
    object: 'оборудование КИП',
    conceptId: 'instrumentation-calibration'
  }),
  makeReviewEvidence({
    evidenceId: 'ev-rev-001-cal',
    sourceId: 'review-1',
    quote: 'покажите расчёт абсолютной и относительной погрешностей',
    action: 'расчёт погрешностей',
    object: 'проверка прибора',
    conceptId: 'instrumentation-calibration'
  }),

  // 5. Мониторинг и устранение неисправностей АСУ ТП и SCADA (4 employer_id, 4 вакансии)
  makeVacancyEvidence({
    evidenceId: 'ev-vac-001-scada',
    sourceId: 'vac-001',
    quote: 'Техническое обслуживание, диагностика, обеспечение надежной и безопасной эксплуатации систем АСУТП, ПЛК, SCADA и КИПиА.',
    language: 'ru',
    kind: 'action',
    action: 'техническое обслуживание и диагностика',
    object: 'системы АСУТП и SCADA',
    conceptId: 'scada-asutp-troubleshooting'
  }),
  makeVacancyEvidence({
    evidenceId: 'ev-vac-007-scada',
    sourceId: 'vac-007',
    quote: 'Оперативно корректировать неисправности или какие-либо нарушения каналов передачи информации, в техническом и программном обеспечении АСУ ТП',
    language: 'ru',
    kind: 'action',
    action: 'корректировать неисправности',
    object: 'каналы передачи и ПО АСУ ТП',
    conceptId: 'scada-asutp-troubleshooting'
  }),
  makeVacancyEvidence({
    evidenceId: 'ev-vac-018-scada',
    sourceId: 'vac-018',
    quote: 'мониторинга технического состояния и безопасной эксплуатации поточных анализаторов качества и связанного оборудования, а также принимать меры по устранению неисправностей',
    language: 'ru',
    kind: 'action',
    action: 'мониторинг и устранение неисправностей',
    object: 'анализаторы качества и связанное оборудование',
    conceptId: 'scada-asutp-troubleshooting'
  }),
  makeVacancyEvidence({
    evidenceId: 'ev-vac-020-scada',
    sourceId: 'vac-020',
    quote: 'Проведение мониторинга и анализа состояния систем АСУТП, ИСУП',
    language: 'ru',
    kind: 'action',
    action: 'мониторинг и анализ состояния',
    object: 'системы АСУТП, ИСУП',
    conceptId: 'scada-asutp-troubleshooting'
  }),

  // 6. Диагностика цифровых позиционеров клапанов (vac-017 action + vac-016 mention + review-3 отдельно)
  makeVacancyEvidence({
    evidenceId: 'ev-vac-017-pos',
    sourceId: 'vac-017',
    quote: 'Performs configuration, setup, calibration, and diagnostics of digital positioners on control valves and emergency shutdown valves',
    language: 'en',
    kind: 'action',
    action: 'calibration and diagnostics',
    object: 'digital positioners on control valves',
    qualifiers: ['emergency shutdown valves'],
    conceptId: 'valve-positioner-diagnostics'
  }),
  makeVacancyEvidence({
    evidenceId: 'ev-vac-016-pos-mention',
    sourceId: 'vac-016',
    quote: 'High level expertise in Rosemount Smart Instrumentation, DVC Smart Positioners',
    language: 'en',
    kind: 'mention',
    action: '',
    object: 'DVC Smart Positioners',
    qualifiers: ['Rosemount Smart Instrumentation'],
    conceptId: 'valve-positioner-diagnostics'
  }),
  makeReviewEvidence({
    evidenceId: 'ev-rev-003-pos',
    sourceId: 'review-3',
    quote: 'При проверке позиционера поясните, какие признаки указывают на неисправность клапана',
    action: 'проверка и выявление признаков неисправности',
    object: 'позиционер клапана',
    conceptId: 'valve-positioner-diagnostics'
  }),

  // 7. Промышленные протоколы (HART, Modbus, Profibus)
  makeVacancyEvidence({
    evidenceId: 'ev-vac-009-hart',
    sourceId: 'vac-009',
    quote: 'с применением тестовых приборов: HART-коммуникатор',
    language: 'ru',
    kind: 'action',
    action: 'применение тестового прибора',
    object: 'HART-коммуникатор',
    conceptId: 'industrial-protocols'
  }),
  makeVacancyEvidence({
    evidenceId: 'ev-vac-006-proto-mention',
    sourceId: 'vac-006',
    quote: 'Знание принципов передачи данных по интерфейсам 4-20 мА, HART, Modbus, Profibus',
    language: 'mixed',
    kind: 'mention',
    action: '',
    object: '4-20 мА, HART, Modbus, Profibus',
    conceptId: 'industrial-protocols'
  }),

  // 8. Техническое сопровождение КИПиА
  makeVacancyEvidence({
    evidenceId: 'ev-vac-012-support',
    sourceId: 'vac-012',
    quote: 'Предоставлять техническую поддержку, обеспечивать оптимальную работу оборудования и средств КИПиА',
    language: 'ru',
    kind: 'action',
    action: 'техническая поддержка',
    object: 'оборудование и средства КИПиА',
    conceptId: 'kipia-support'
  }),
  makeVacancyEvidence({
    evidenceId: 'ev-vac-008-support',
    sourceId: 'vac-008',
    quote: 'разработка и внедрение проектов АСУТП добычи и подготовки нефти',
    language: 'ru',
    kind: 'action',
    action: 'разработка и внедрение',
    object: 'проекты АСУТП',
    conceptId: 'kipia-support'
  })
]

const matches: readonly ModuleSkillMatch[] = [
  {
    conceptId: 'instrumentation-calibration',
    moduleId: 'module-1',
    status: 'covered',
    matchedOutcomeId: 'outcome-1',
    note: {
      ru: 'Расчёт абсолютной и относительной погрешностей уже закреплён в результате outcome-1.',
      kk: 'Абсолюттік және салыстырмалы қателіктерді есептеу outcome-1 нәтижесінде қамтылған.'
    }
  },
  {
    conceptId: 'automation-commissioning',
    moduleId: 'module-1',
    status: 'partial',
    matchedOutcomeId: 'outcome-1',
    note: {
      ru: 'Проверяется расчёт погрешности, но нет практической регулировки и пусконаладки контура на процессе.',
      kk: 'Қателікті есептеу тексеріледі, бірақ процестегі іске қосу және реттеу тәжірибесі жоқ.'
    }
  },
  {
    conceptId: 'industrial-protocols',
    moduleId: 'module-1',
    status: 'gap',
    matchedOutcomeId: null,
    note: {
      ru: 'В модуле измерений нет работы с HART-коммуникатором и промышленными интерфейсами.',
      kk: 'Өлшеу модулінде HART-коммуникатор және өнеркәсіптік интерфейстермен жұмыс жоқ.'
    }
  },
  {
    conceptId: 'kipia-support',
    moduleId: 'module-1',
    status: 'partial',
    matchedOutcomeId: 'outcome-1',
    note: {
      ru: 'Базовая метрологическая проверка покрыта, эксплуатационное сопровождение описано частично.',
      kk: 'Базалық метрологиялық тексеру қамтылған, пайдалану сүйемелдеуі ішінара сипатталған.'
    }
  },
  {
    conceptId: 'plc-diagnosis',
    moduleId: 'module-2',
    status: 'gap',
    matchedOutcomeId: null,
    note: {
      ru: 'В модуле «Промышленные контроллеры» проверяется только сопоставление входов (outcome-2). Навык диагностики и локализации неисправностей ПЛК отсутствует.',
      kk: '«Өнеркәсіптік контроллерлер» модулінде тек кірістерді сәйкестендіру (outcome-2) тексеріледі. ПЛК ақауларын диагностикалау дағдысы жоқ.'
    }
  },
  {
    conceptId: 'plc-programming-config',
    moduleId: 'module-2',
    status: 'gap',
    matchedOutcomeId: null,
    note: {
      ru: 'Программирование и конфигурирование контроллеров не отражено в результатах обучения V1.',
      kk: 'Контроллерлерді бағдарламалау және конфигурациялау V1 оқыту нәтижелерінде көрсетілмеген.'
    }
  },
  {
    conceptId: 'valve-positioner-diagnostics',
    moduleId: 'module-2',
    status: 'gap',
    matchedOutcomeId: null,
    note: {
      ru: 'Диагностика цифровых позиционеров клапанов отсутствует в текущем перечне модулей.',
      kk: 'Клапандардың цифрлық позиционерлерін диагностикалау ағымдағы модульдерде жоқ.'
    }
  },
  {
    conceptId: 'scada-asutp-troubleshooting',
    moduleId: 'module-3',
    status: 'partial',
    matchedOutcomeId: 'outcome-3',
    note: {
      ru: 'В outcome-3 проверяется разбор журнала SCADA, но не проверяется локализация нарушения канала связи АСУ ТП.',
      kk: 'outcome-3 нәтижесінде SCADA журналын талдау бар, бірақ АБЖ байланыс арнасының ақауын оқшаулау жоқ.'
    }
  }
]

const recommendations: readonly SkillRecommendation[] = [
  {
    conceptId: 'plc-diagnosis',
    moduleId: 'module-2',
    priorityReason: {
      ru: 'Критичный пробел в профильном модуле «Промышленные контроллеры»: навык подтверждён двумя разными организациями в выборке (iQ-SOLUTIONS и Bolashak, обе публикации архивные) и напрямую поддержан педагогическим отзывом наставника практики (review-2), тогда как текущий результат outcome-2 проверяет только сопоставление адресов входов.',
      kk: '«Өнеркәсіптік контроллерлер» бейіндік модуліндегі маңызды олқылық: дағды іріктемедегі екі түрлі ұйыммен расталған (iQ-SOLUTIONS және Bolashak, екеуі де мұрағатта) және тәлімгер пікірімен (review-2) қолдау тапқан, ал қазіргі outcome-2 тек кіріс мекенжайларын сәйкестендіруді тексереді.'
    },
    beforeOutcome: modules[1]?.outcomes[0] ?? null,
    proposedOutcome: {
      text: {
        ru: 'Выполнить диагностику и локализацию неисправности канала ввода/вывода ПЛК на учебном стенде с обоснованием причины по таблице входов и индикации контроллера.',
        kk: 'Оқу стендінде кіріс кестесі мен контроллер индикациясы негізінде ПЛК енгізу/шығару арнасының ақауын диагностикалап, себебін дәлелдеу.'
      },
      action: {
        ru: 'Диагностировать и локализовать неисправность',
        kk: 'Ақауды диагностикалау және оқшаулау'
      },
      object: {
        ru: 'Канал ввода/вывода промышленного контроллера (ПЛК)',
        kk: 'Өнеркәсіптік контроллердің (ПЛК) енгізу/шығару арнасы'
      },
      criterion: {
        ru: 'Студент за отведённое время верно определяет тип и адрес неисправного канала (обрыв цепи датчика, ложный сигнал или сбой модуля) и подтверждает вывод показаниями таблицы входов ПЛК.',
        kk: 'Студент берілген уақыт ішінде ақаулы арнаның түрі мен мекенжайын дұрыс анықтап, қорытындысын ПЛК кірістер кестесінің көрсеткіштерімен растайды.'
      }
    },
    standTask: {
      title: {
        ru: 'Практическая проверка: диагностика отказа канала ПЛК на учебном стенде',
        kk: 'Практикалық тексеру: оқу стендінде ПЛК арнасының ақауын диагностикалау'
      },
      durationMinutes: 45,
      equipment: [
        {
          ru: 'Учебный стенд с промышленным контроллером (ПЛК) и модулями дискретных/аналоговых входов',
          kk: 'Өнеркәсіптік контроллері (ПЛК) және дискретті/аналогты кіріс модульдері бар оқу стенді'
        },
        {
          ru: 'Имитаторы датчиков давления/уровня и тумблеры ввода неисправностей',
          kk: 'Қысым/деңгей датчиктерінің имитаторлары және ақау енгізу ауыстырғыштары'
        },
        {
          ru: 'Цифровой мультиметр, электрическая схема подключений и таблица адресов входов/выходов',
          kk: 'Цифрлық мультиметр, қосылу сұлбасы және кіріс/шығыс мекенжайлар кестесі'
        },
        {
          ru: 'Рабочее место со средой мониторинга ПЛК (таблица состояний и буфер диагностики)',
          kk: 'ПЛК мониторинг ортасы бар жұмыс орны (күй кестесі және диагностика буфері)'
        }
      ],
      faultScenario: {
        ru: 'Преподаватель скрыто активирует одну из типовых неисправностей стенда (например, обрыв линии дискретного датчика на входе I0.3 или выход аналогового канала 4–20 мА за нижний порог). Схема стенда в режиме работы не запускает исполнительный механизм и формирует аварию.',
        kk: 'Оқытушы стендтегі типтік ақаулардың бірін жасырын іске қосады (мысалы, I0.3 кірісіндегі дискретті датчик тізбегінің үзілуі немесе 4–20 мА аналогты арнасының төменгі шектен шығуы). Стенд орындаушы механизмді іске қоспай, апат белгісін береді.'
      },
      steps: [
        {
          ru: 'Проверить безопасность питания стенда и зафиксировать текущую светодиодную индикацию CPU и модулей ввода/вывода.',
          kk: 'Стенд қоректенуінің қауіпсіздігін тексеріп, CPU және енгізу/шығару модульдерінің жарық диодты индикациясын тіркеу.'
        },
        {
          ru: 'Считать таблицу состояний входов и диагностический буфер ПЛК, сопоставив адреса с принципиальной схемой стенда.',
          kk: 'ПЛК кіріс күйлерінің кестесі мен диагностикалық буферін оқып, мекенжайларды стенд сұлбасымен салыстыру.'
        },
        {
          ru: 'Выполнить контрольный замер напряжения/тока на клеммнике проблемного канала мультиметром, отделив отказ датчика от отказа входа ПЛК.',
          kk: 'Мәселелі арнаның клеммнигінде мультиметрмен кернеу/ток өлшеу арқылы датчик ақауын ПЛК кіріс ақауынан ажырату.'
        },
        {
          ru: 'Оформить краткий протокол диагностики с указанием адреса канала, измеренных значений, причины отказа и меры восстановления.',
          kk: 'Арна мекенжайы, өлшенген мәндер, ақау себебі және қалпына келтіру шарасы көрсетілген қысқаша диагностика хаттамасын толтыру.'
        }
      ],
      expectedArtifact: {
        ru: 'Заполненный лист диагностики стенда с точным адресом неисправного канала, скриншотом/выпиской таблицы входов и подтверждением восстановления нормального цикла после устранения обрыва.',
        kk: 'Ақаулы арнаның нақты мекенжайы, кірістер кестесінің үзіндісі және ақау жойылғаннан кейінгі қалыпты циклді растайтын диагностика парағы.'
      },
      criteria: [
        {
          id: 'crit-plc-1',
          text: {
            ru: 'Соблюдена последовательность безопасной проверки и считана индикация CPU/модулей ПЛК.',
            kk: 'Қауіпсіз тексеру реті сақталып, CPU және ПЛК модульдерінің индикациясы дұрыс оқылды.'
          }
        },
        {
          id: 'crit-plc-2',
          text: {
            ru: 'Верно определён физический адрес неисправного канала по схеме и таблице входов.',
            kk: 'Сұлба мен кірістер кестесі бойынша ақаулы арнаның физикалық мекенжайы дұрыс анықталды.'
          }
        },
        {
          id: 'crit-plc-3',
          text: {
            ru: 'Выполнен корректный контрольный замер на клеммах, разграничены неисправность датчика и модуля ПЛК.',
            kk: 'Клеммаларда бақылау өлшеуі дұрыс орындалып, датчик пен ПЛК модулінің ақауы ажыратылды.'
          }
        },
        {
          id: 'crit-plc-4',
          text: {
            ru: 'Вывод в отчёте письменно обоснован показаниями входов ПЛК (в соответствии с замечанием наставника).',
            kk: 'Есептегі қорытынды ПЛК кіріс көрсеткіштерімен жазбаша дәлелденді.'
          }
        },
        {
          id: 'crit-plc-5',
          text: {
            ru: 'После устранения имитируемого отказа подтверждён штатный запуск стенда без ложных срабатываний.',
            kk: 'Имитацияланған ақау жойылған соң стендтің қалыпты іске қосылуы расталды.'
          }
        }
      ]
    }
  },
  {
    conceptId: 'scada-asutp-troubleshooting',
    moduleId: 'module-3',
    priorityReason: {
      ru: 'Четыре разные организации (включая KPI и Эмбамунайгаз) требуют не только чтения журнала SCADA, но и оперативного выявления и устранения нарушений каналов передачи и сбоев АСУ ТП.',
      kk: 'Төрт түрлі ұйым (KPI және Ембімұнайгаз қоса) тек SCADA журналын оқуды емес, деректер арналары мен АБЖ ақауларын жедел анықтап жоюды талап етеді.'
    },
    beforeOutcome: modules[2]?.outcomes[0] ?? null,
    proposedOutcome: {
      text: {
        ru: 'Локализовать нарушение канала передачи данных между контроллером и АРМ SCADA по журналу событий и диагностике связи.',
        kk: 'Оқиғалар журналы мен байланыс диагностикасы бойынша контроллер мен SCADA АЖО арасындағы деректер беру арнасының ақауын оқшаулау.'
      },
      action: {
        ru: 'Локализовать нарушение канала связи',
        kk: 'Байланыс арнасының бұзылуын оқшаулау'
      },
      object: {
        ru: 'Канал передачи данных АСУ ТП — SCADA',
        kk: 'АБЖ — SCADA деректер беру арнасы'
      },
      criterion: {
        ru: 'Установлена точка потери связи (датчик, контроллер или линия опроса SCADA) и зафиксированы коды качества тегов (Bad/Uncertain).',
        kk: 'Байланыс үзілген нүкте анықталып, тегтердің сапа кодтары (Bad/Uncertain) дұрыс тіркелді.'
      }
    },
    standTask: {
      title: {
        ru: 'Практическая проверка: диагностика потери связи и качества тегов в SCADA',
        kk: 'Практикалық тексеру: SCADA-да байланыс үзілуі мен тег сапасын диагностикалау'
      },
      durationMinutes: 40,
      equipment: [
        {
          ru: 'Учебный АРМ оператора с локальной SCADA-мнемосхемой и журналом аварий',
          kk: 'Жергілікті SCADA-мнемосұлбасы мен апат журналы бар оператордың оқу АЖО-сы'
        },
        {
          ru: 'Контроллер / эмулятор опроса Modbus TCP с возможностью отключения линии',
          kk: 'Желіні ажырату мүмкіндігі бар контроллер / Modbus TCP сұрау эмуляторы'
        }
      ],
      faultScenario: {
        ru: 'На мнемосхеме SCADA часть параметров переходит в статус «Недостоверно (Bad)», при этом остальные сигналы обновляются штатно. Необходимо определить первопричину по журналу и параметрам опроса.',
        kk: 'SCADA мнемосұлбасында параметрлердің бір бөлігі «Дәйексіз (Bad)» күйіне өтеді, ал қалған сигналдар қалыпты жаңарып тұрады. Журнал мен сұрау параметрлері арқылы бастапқы себепті анықтау қажет.'
      },
      steps: [
        {
          ru: 'Открыть журнал событий SCADA и отфильтровать первую запись перехода качества тегов в Bad.',
          kk: 'SCADA оқиғалар журналын ашып, тег сапасының Bad күйіне өткен алғашқы жазбасын сүзу.'
        },
        {
          ru: 'Проверить статус драйвера опроса и счётчик ошибок обмена на контроллер.',
          kk: 'Сұрау драйверінің күйін және контроллермен алмасу қателерінің есептегішін тексеру.'
        },
        {
          ru: 'Сформировать отчёт с первопричиной и подтвердить восстановление статуса Good после устранения сбоя.',
          kk: 'Бастапқы себебі бар есеп жасап, ақау жойылғаннан кейін Good күйінің қалпына келуін растау.'
        }
      ],
      expectedArtifact: {
        ru: 'Карта разбора инцидента с хронологией, списком затронутых тегов и подтверждённой причиной обрыва.',
        kk: 'Хронологиясы, әсер еткен тегтер тізімі және үзілудің расталған себебі бар инцидентті талдау картасы.'
      },
      criteria: [
        {
          id: 'crit-scada-1',
          text: {
            ru: 'Точно определено время и источник первого события потери достоверности.',
            kk: 'Дәйектіліктің жоғалуы туралы алғашқы оқиғаның уақыты мен көзі дәл анықталды.'
          }
        },
        {
          id: 'crit-scada-2',
          text: {
            ru: 'Корректно разграничены сбой технологического датчика и сбой канала опроса.',
            kk: 'Технологиялық датчик ақауы мен сұрау арнасының ақауы дұрыс ажыратылды.'
          }
        },
        {
          id: 'crit-scada-3',
          text: {
            ru: 'Подтверждено восстановление актуальных показаний на мнемосхеме SCADA.',
            kk: 'SCADA мнемосұлбасында өзекті көрсеткіштердің қалпына келуі расталды.'
          }
        }
      ]
    }
  },
  {
    conceptId: 'valve-positioner-diagnostics',
    moduleId: 'module-2',
    priorityReason: {
      ru: 'Отдельное специализированное требование (vac-017) по диагностике цифровых позиционеров клапанов, подкреплённое учебным отзывом наставника (review-3) и не покрытое текущими модулями.',
      kk: 'Клапандардың цифрлық позиционерлерін диагностикалау бойынша бөлек талап (vac-017), тәлімгер пікірімен (review-3) толықтырылған және қазіргі модульдерде қамтылмаған.'
    },
    beforeOutcome: null,
    proposedOutcome: {
      text: {
        ru: 'Провести базовую калибровку и диагностику цифрового позиционера регулирующего клапана с выявлением признаков механического заедания или утечки воздуха.',
        kk: 'Реттеуші клапанның цифрлық позиционерін базалық калибрлеу мен диагностикалауды жүргізіп, механикалық кептелу немесе ауа жылыстау белгілерін анықтау.'
      },
      action: {
        ru: 'Калибровать и диагностировать',
        kk: 'Калибрлеу және диагностикалау'
      },
      object: {
        ru: 'Цифровой позиционер регулирующего клапана',
        kk: 'Реттеуші клапанның цифрлық позиционері'
      },
      criterion: {
        ru: 'Снята характеристика хода штока (0–100%), отклонение не превышает допуска, признаки неисправности клапана аргументированы.',
        kk: 'Шток жүрісінің сипаттамасы (0–100%) алынып, ауытқу шектен аспайды және клапан ақауының белгілері дәлелденді.'
      }
    },
    standTask: {
      title: {
        ru: 'Практическая проверка: диагностика цифрового позиционера на стенде клапана',
        kk: 'Практикалық тексеру: клапан стендінде цифрлық позиционерді диагностикалау'
      },
      durationMinutes: 40,
      equipment: [
        {
          ru: 'Учебный пневматический регулирующий клапан с цифровым позиционером',
          kk: 'Цифрлық позиционері бар оқу пневматикалық реттеуші клапаны'
        },
        {
          ru: 'Калибратор токовой петли 4–20 мА / HART-коммуникатор',
          kk: '4–20 мА ток ілмегінің калибраторы / HART-коммуникатор'
        }
      ],
      faultScenario: {
        ru: 'При подаче управляющего сигнала 12 мА фактическое положение штока клапана отстаёт от заданных 50%. Студент должен проверить ноль/диапазон и назвать признаки неисправности.',
        kk: '12 мА басқару сигналын бергенде клапан штогының нақты орны 50%-дан кешігіп тұрады. Студент нөл/диапазонды тексеріп, ақау белгілерін атауы тиіс.'
      },
      steps: [
        {
          ru: 'Проверить давление питания КИП-воздуха и соответствие входного сигнала 4–20 мА.',
          kk: 'БӨА-ауа қысымын және 4–20 мА кіріс сигналының сәйкестігін тексеру.'
        },
        {
          ru: 'Прогнать клапан по точкам 0–25–50–75–100% в прямом и обратном ходе, зафиксировав гистерезис.',
          kk: 'Клапанды 0–25–50–75–100% нүктелері бойынша тура және кері жүрісте өткізіп, гистерезисті тіркеу.'
        },
        {
          ru: 'Описать признаки неисправности клапана и выполнить автокалибровку позиционера.',
          kk: 'Клапан ақауының белгілерін сипаттап, позиционерді автокалибрлеуден өткізу.'
        }
      ],
      expectedArtifact: {
        ru: 'Таблица прогонки хода клапана и краткое заключение о признаках неисправности.',
        kk: 'Клапан жүрісінің тексеру кестесі және ақау белгілері туралы қысқаша қорытынды.'
      },
      criteria: [
        {
          id: 'crit-pos-1',
          text: {
            ru: 'Сняты показания во всех пяти контрольных точках в прямом и обратном ходе.',
            kk: 'Барлық бес бақылау нүктесінде тура және кері жүріс көрсеткіштері алынды.'
          }
        },
        {
          id: 'crit-pos-2',
          text: {
            ru: 'Верно названы диагностические признаки заедания штока или падения давления воздуха.',
            kk: 'Штоктың кептелуі немесе ауа қысымының төмендеуінің диагностикалық белгілері дұрыс аталды.'
          }
        },
        {
          id: 'crit-pos-3',
          text: {
            ru: 'После калибровки погрешность позиционирования возвращена в допустимый предел.',
            kk: 'Калибрлеуден кейін позициялау қателігі рұқсат етілген шекке қайтарылды.'
          }
        }
      ]
    }
  }
]

const vac011 = vacById.get('vac-011')!
const vac013 = vacById.get('vac-013')!
const vac017 = vacById.get('vac-017')!

const excludedCases: readonly ExcludedCaseNote[] = [
  {
    conceptId: 'plc-diagnosis',
    sourceId: 'vac-011',
    kind: 'mention_only',
    ...span(vac011.text, 'Работа с контроллерами (ПЛК)'),
    explanation: {
      ru: 'Указана только общая работа с ПЛК без явного требования диагностики или поиска неисправностей контроллера. Отнесено к упоминаниям технологии.',
      kk: 'Тек ПЛК-мен жалпы жұмыс көрсетілген, контроллерді диагностикалау немесе ақау іздеу талабы жоқ. Технология аталуына жатқызылды.'
    }
  },
  {
    conceptId: 'plc-diagnosis',
    sourceId: 'vac-013',
    kind: 'mention_only',
    ...span(
      vac013.text,
      'Опыт работы с PLC, DCS, SCADA, таких производителей как Allen Bradley, Hima Sella, Honeywell'
    ),
    explanation: {
      ru: 'Упомянут опыт работы с линейкой контроллеров (mention), конкретное действие «диагностика» в отрывке не подтверждено.',
      kk: 'Контроллерлермен жұмыс тәжірибесі ғана аталған (mention), үзіндіде нақты «диагностика» әрекеті расталмаған.'
    }
  },
  {
    conceptId: 'plc-diagnosis',
    sourceId: 'vac-017',
    kind: 'different_object',
    ...span(vac017.text, 'diagnostics of digital positioners on control valves'),
    explanation: {
      ru: 'Действие «diagnostics» относится к цифровым позиционерам клапанов, а не к промышленным контроллерам (ПЛК). Выделено в отдельный навык.',
      kk: '«diagnostics» әрекеті өнеркәсіптік контроллерлерге емес, клапандардың цифрлық позиционерлеріне қатысты. Бөлек дағды ретінде шығарылды.'
    }
  }
]

export const DEMO_SNAPSHOT: TalapSnapshot = {
  schemaVersion: '1.0.0',
  profile: {
    region: { ru: 'Атырауская область', kk: 'Атырау облысы' },
    industry: { ru: 'Нефтегазовая промышленность', kk: 'Мұнай-газ өнеркәсібі' },
    specialtyCode: '07140100',
    specialtyName: {
      ru: 'Автоматизация и управление технологическими процессами (по профилю)',
      kk: 'Технологиялық процестерді автоматтандыру және басқару (бейін бойынша)'
    },
    qualificationCode: '4S07140102',
    qualificationName: {
      ru: 'Техник-электромеханик',
      kk: 'Техник-электромеханик'
    },
    capturedOn: '2026-12-17',
    sourceMode: 'demo',
    sourceLabel: 'data/atyrau (20 публикаций · 12 организаций · 3 модуля · 3 отзыва)'
  },
  employers,
  vacancies,
  reviews,
  modules,
  concepts,
  evidence,
  matches,
  recommendations,
  excludedCases
}
