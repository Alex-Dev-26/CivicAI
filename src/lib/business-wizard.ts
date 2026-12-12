import { BriefcaseBusiness } from "lucide-react";
import {
  CITIZEN_FIELDS,
  type LifeEvent,
  type LifeEventStep,
  type WalletField,
} from "@/lib/life-events";
import {
  prepareLifeEventForms,
  validateWallet,
  type CitizenWallet,
  type PreparedForm,
} from "@/lib/life-event-forms";

export type BusinessEntityType = "tp" | "dooel" | "doo" | "pdoo";
export type SubmissionChannel = "e-registration" | "agent";
export type EmploymentPlan = "employing" | "founder-only";
export type VatPlan = "standard" | "voluntary-vat";

export type BusinessWizardProfile = {
  entityType: BusinessEntityType;
  submissionChannel: SubmissionChannel;
  employmentPlan: EmploymentPlan;
  vatPlan: VatPlan;
};

export const DEFAULT_BUSINESS_PROFILE: BusinessWizardProfile = {
  entityType: "dooel",
  submissionChannel: "e-registration",
  employmentPlan: "employing",
  vatPlan: "standard",
};

export type BusinessTypeOption = {
  id: BusinessEntityType;
  shortLabel: string;
  fullTitle: string;
  owners: string;
  liability: string;
  bestFor: string;
  tagline: string;
  tooltipDetail: string;
  badges: string[];
  sourceUrl: string;
};

export const BUSINESS_TYPE_OPTIONS: BusinessTypeOption[] = [
  {
    id: "tp",
    shortLabel: "ТП",
    fullTitle: "Трговец поединец",
    owners: "1 физичко лице",
    liability: "Лична",
    bestFor: "Самостојни вршители на дејност, занаетчии и даватели на услуги",
    tagline: "Самостојни вршители на дејност, занаетчии и даватели на услуги",
    tooltipDetail:
      "Физичко лице кое самостојно врши трговска дејност. Нема потреба од основачки влог за друштво, но трговецот поединец одговара за обврските лично со целиот свој имот.",
    badges: ["1 физичко лице", "Лична одговорност"],
    sourceUrl: "https://uslugi.gov.mk/lifeevent/zapochnuvanje-biznis-111",
  },
  {
    id: "dooel",
    shortLabel: "ДООЕЛ",
    fullTitle: "Друштво со ограничена одговорност од едно лице",
    owners: "1 сопственик",
    liability: "Ограничена",
    bestFor: "Компанија со еден основач и можност за понатамошен раст",
    tagline: "Компанија со еден основач и можност за понатамошен раст",
    tooltipDetail:
      "Еден основач формира правно лице одвоено од личниот имот. Се регистрира електронски во ЦРРСМ со Изјава за основање и пропишани изјави.",
    badges: ["1 сопственик", "Ограничена одговорност"],
    sourceUrl:
      "https://uslugi.gov.mk/service/osnovanje-na-drushtvo-so-ogranichena-odgovornost-od-edno-lice-dooel-5026",
  },
  {
    id: "doo",
    shortLabel: "ДОО",
    fullTitle: "Друштво со ограничена одговорност (повеќе содружници)",
    owners: "2 или повеќе",
    liability: "Ограничена",
    bestFor: "Партнерски бизнис со повеќе содружници",
    tagline: "Партнерски бизнис со повеќе содружници",
    tooltipDetail:
      "Двајца или повеќе основачи склучуваат Договор за основање. Се поднесува електронски преку е-Регистрација.",
    badges: ["2 или повеќе", "Ограничена одговорност"],
    sourceUrl:
      "https://uslugi.gov.mk/service/Основање-на-Друштво-со-ограничена-одговорност-ДОО-5304",
  },
  {
    id: "pdoo",
    shortLabel: "ПДОО",
    fullTitle: "Поедноставено друштво со ограничена одговорност",
    owners: "1 до 3 физички лица",
    liability: "Ограничена",
    bestFor: "Помал почетен бизнис со поедноставени услови, главнина од 1 евро",
    tagline: "Помал почетен бизнис со поедноставени услови, главнина од 1 евро",
    tooltipDetail:
      "Поедноставено ДОО за 1 до 3 физички лица согласно Законот за трговските друштва, со минимална основна главнина од 1 евро.",
    badges: ["1 до 3 физички лица", "Ограничена одговорност", "Главнина од 1 евро"],
    sourceUrl: "https://www.crm.com.mk/mk/uslugi/izvrsham-upis-ili-zavrsham-obvrska/osnovaj-nov-subjekt",
  },
];

const CRM_INTEGRATED_URL =
  "https://www.crm.com.mk/mk/uslugi/izvrsham-upis-ili-zavrsham-obvrska/osnovaj-nov-subjekt/samostojna-registratsija-na-subjekt";
const UJP_VAT_URL =
  "https://uslugi.gov.mk/service/registraciјa-za-celi-na-danokot-na-dodadena-vrednost-1661";
const FZO_URL = "https://fzo.org.mk/utvrduvane-steknuvane-na-svojstvo-na-osigureno-lice";
const PIOM_URL =
  "https://uslugi.gov.mk/service/izdavanje-na-izvod-od-kompјuterski-zapis-obrazec-mm-od-priјavaodјava-vo-zadolzhitelno-sociјal-5010";
const UNCONFIRMED_FEE = "Не е потврден износ — проверете ја актуелната тарифа кај институцијата.";
const UNCONFIRMED_DEADLINE = "Не е потврден рок — проверете кај надлежната институција.";

export function getBusinessFields(profile: BusinessWizardProfile): WalletField[] {
  const entityLabel =
    profile.entityType === "tp"
      ? "ТП"
      : profile.entityType === "doo"
        ? "ДОО"
        : profile.entityType === "pdoo"
          ? "ПДОО"
          : "ДООЕЛ";

  const fields: WalletField[] = [
    {
      id: "companyName",
      label: `Посакуван назив на бизнисот (${entityLabel})`,
      required: true,
    },
    { id: "companyAddress", label: "Адреса на седиште", required: true },
    { id: "activity", label: "Приоритетна дејност / опис на работа", required: true },
  ];

  if (profile.entityType === "doo") {
    fields.push({
      id: "coFounders",
      label: "Содружници / партнери (имиња и удели)",
      required: true,
    });
  }

  if (profile.submissionChannel === "agent") {
    fields.push({
      id: "agentName",
      label: "Овластен регистрационен агент / сметководител (ако е избран)",
      required: false,
    });
  }

  if (profile.employmentPlan === "employing") {
    fields.push({
      id: "employmentDate",
      label: "Планиран датум на прво вработување",
      required: false,
      type: "date",
    });
  }

  return fields;
}

export function buildTailoredBusinessEvent(profile: BusinessWizardProfile): LifeEvent {
  const option =
    BUSINESS_TYPE_OPTIONS.find((item) => item.id === profile.entityType) ??
    BUSINESS_TYPE_OPTIONS[0]!;
  const fields = getBusinessFields(profile);
  const commonIds = CITIZEN_FIELDS.map((f) => f.id);
  const baseCompanyIds = ["companyName", "companyAddress", "activity"];
  const crmFieldIds = [
    ...commonIds,
    ...baseCompanyIds,
    ...(profile.entityType === "doo" ? ["coFounders"] : []),
    ...(profile.submissionChannel === "agent" ? ["agentName"] : []),
  ];

  const agentDocNote =
    profile.submissionChannel === "agent"
      ? ["Полномошно за овластен регистрационен агент"]
      : ["Дигитален сертификат (електронски потпис) за самостојно е-поднесување"];

  const crmStep: LifeEventStep =
    profile.entityType === "tp"
      ? {
          id: "company-register",
          title: "Упис на Трговец поединец (ТП)",
          institution: "ЦРРСМ — Централен регистар",
          required_documents: [
            "Пријава за упис на трговец поединец",
            "Важечки документ за идентификација",
            "Заверено потпишување / ЗП образец според правилата на ЦРРСМ",
            ...agentDocNote,
          ],
          estimated_fee: UNCONFIRMED_FEE,
          estimated_deadline: "Се проверува во ЦРРСМ според начинот на поднесување.",
          guidance:
            "Трговец поединец се запишува како физичко лице кое врши трговска дејност и лично одговара со својот имот. Проверете ги точните прилози за вашата дејност во ЦРРСМ.",
          source_url: option.sourceUrl,
          form_template: {
            title: "Подготвително барање за упис на Трговец поединец (ТП)",
            fields: crmFieldIds,
            request_text:
              "Барам подготовка и спроведување на упис на трговец поединец (ТП) во Централниот регистар со наведениот назив, седиште и приоритетна дејност, со приложување на пропишаните докази за идентификација.",
          },
        }
      : profile.entityType === "doo"
        ? {
            id: "company-register",
            title: "Упис на основање на ДОО (повеќе содружници)",
            institution: "ЦРРСМ — Централен регистар",
            required_documents: [
              "Пријава за упис преку е-Регистрација",
              "Акт за основање — Договор за основање потпишан од содружниците",
              "Важечки документи за идентификација на основачите и управителот",
              "ЗП образец и изјава согласно Законот за трговските друштва",
              ...agentDocNote,
            ],
            estimated_fee:
              "Бесплатно електронско поднесување според порталскиот извадок; проверете ги евентуалните агентски или нотарски трошоци.",
            estimated_deadline: "4 часа од аплицирање според порталот uslugi.gov.mk.",
            guidance:
              "Уписот се врши електронски преку е-Регистрација (самостојно со дигитален сертификат или преку Регистрационен агент). Управителот мора да е деловно способен.",
            source_url: option.sourceUrl,
            form_template: {
              title: "Подготвително барање за упис на основање ДОО",
              fields: crmFieldIds,
              request_text:
                "Барам подготовка и обработка на електронска пријава за основање друштво со ограничена одговорност (ДОО) со наведените содружници, назив, седиште и дејност, со приложување на договорот за основање и ЗП образец.",
            },
          }
        : {
            id: "company-register",
            title: "Упис на основање на ДООЕЛ",
            institution: "ЦРРСМ — Централен регистар",
            required_documents: [
              "Пријава за упис преку е-Регистрација",
              "Акт за основање — Изјава за основање",
              "Важечки документ за идентификација",
              "ЗП образец и пропишани изјави",
              ...agentDocNote,
            ],
            estimated_fee:
              "На порталот не е дефиниран надоместок за е-услугата; проверете ја тарифата на ЦРРСМ и евентуалните агентски трошоци.",
            estimated_deadline: "4 часа од аплицирање според порталот uslugi.gov.mk.",
            guidance:
              "Основањето на ДООЕЛ се врши електронски преку системот за е-Регистрација. Овој документ е подготвителен нацрт и не ја заменува официјалната Изјава за основање.",
            source_url: option.sourceUrl,
            form_template: {
              title: "Подготвително барање за упис на основање ДООЕЛ",
              fields: crmFieldIds,
              request_text:
                "Барам подготовка и обработка на електронска пријава за основање друштво со ограничена одговорност од едно лице (ДООЕЛ) со наведениот назив, седиште и дејност, со приложување на изјавата за основање и ЗП образец.",
            },
          };

  const taxStep: LifeEventStep = {
    id: "company-tax",
    title: "Потврда на интегрирана даночна регистрација (ЕДБ)",
    institution: "УЈП — Управа за јавни приходи",
    required_documents: [],
    estimated_fee: UNCONFIRMED_FEE,
    estimated_deadline: UNCONFIRMED_DEADLINE,
    guidance:
      "Уписот во ЦРРСМ е интегриран со доделување единствен даночен број (ЕДБ). Прво проверете го решението од едношалтерскиот систем за да не поднесувате дупликат пријава во УЈП.",
    source_url: CRM_INTEGRATED_URL,
    form_template: {
      title: "Подготвително барање за проверка на доделен ЕДБ и даночно досие",
      fields: [...commonIds, ...baseCompanyIds],
      request_text:
        "Барам проверка на статусот на даночната евиденција и доделениот ЕДБ по интегрираниот упис преку Централниот регистар, како и насока за евентуална регистрација во е-Даноци.",
    },
  };

  const steps: LifeEventStep[] = [crmStep, taxStep];

  if (profile.vatPlan === "voluntary-vat") {
    steps.push({
      id: "company-vat",
      title: "Пријава за регистрација за ДДВ (образец ДДВ-01)",
      institution: "УЈП — Управа за јавни приходи",
      required_documents: ["Пријава за регистрација за данокот на додадена вредност (образец ДДВ-01)"],
      estimated_fee: UNCONFIRMED_FEE,
      estimated_deadline: "Проверете ги важечките рокови и тековниот праг непосредно кај УЈП.",
      guidance:
        "Регистрацијата за ДДВ е посебна постапка со образец ДДВ-01 по која УЈП донесува решение. Не се потпирајте на застарени прагови на интернет — проверете го тековниот праг директно во УЈП.",
      source_url: UJP_VAT_URL,
      form_template: {
        title: "Подготвителен нацрт за пријава за регистрација за ДДВ (ДДВ-01)",
        fields: [...commonIds, ...baseCompanyIds],
        request_text:
          "Барам регистрација за цели на данокот на додадена вредност и упатување за поднесување на пропишаниот образец ДДВ-01 за новооснованиот деловен субјект со наведените податоци.",
      },
    });
  }

  const insuranceFieldIds = [
    ...commonIds,
    ...baseCompanyIds,
    ...(profile.employmentPlan === "employing" ? ["employmentDate"] : []),
  ];

  steps.push(
    profile.employmentPlan === "employing"
      ? {
          id: "company-health",
          title: "Пријава во задолжително здравствено осигурување",
          institution: "ФЗО — Фонд за здравствено осигурување",
          required_documents: [
            "ЗО-1 пријава за здравствено осигурување",
            "М1 пријава за заснован работен однос",
          ],
          estimated_fee: UNCONFIRMED_FEE,
          estimated_deadline: "8 дена од засновање работен однос / стекнување својство според ФЗО.",
          guidance:
            "Се поднесува по добивање на решението од ЦРРСМ и пријавата на вработување. Нацртот подолу служи за подготовка и не го заменува официјалниот образец ЗО-1.",
          source_url: FZO_URL,
          form_template: {
            title: "Подготвително барање за пријава во здравствено осигурување (ЗО-1)",
            fields: insuranceFieldIds,
            request_text:
              "Барам евидентирање и утврдување својство на осигурено лице по основ на заснован работен однос во новооснованиот субјект, со приложување на пропишаниот образец ЗО-1 и М1 пријава.",
          },
        }
      : {
          id: "company-health",
          title: "Проверка на основ за здравствено осигурување",
          institution: "ФЗО — Фонд за здравствено осигурување",
          required_documents: [],
          estimated_fee: UNCONFIRMED_FEE,
          estimated_deadline: "Проверете во рок од 8 дена доколку настане промена на основот.",
          guidance:
            "Бидејќи избравте дека засега нема ново вработување, проверете со ФЗО / сметководител дали вашиот постоечки основ на осигурување останува непроменет.",
          source_url: FZO_URL,
          form_template: {
            title: "Подготвително барање за проверка на статус на здравствено осигурување",
            fields: insuranceFieldIds,
            request_text:
              "Барам проверка на мојот тековен основ на здравствено осигурување по основање на деловниот субјект без засновање нов работен однос, и упатување доколку е потребна промена преку ЗО-1.",
          },
        },
  );

  steps.push({
    id: "company-pension",
    title:
      profile.employmentPlan === "employing"
        ? "Евиденција во пензиско и инвалидско осигурување (М1/М2)"
        : "Проверка на статус во пензиско и инвалидско осигурување",
    institution: "ПИОМ — Фонд за пензиско и инвалидско осигурување",
    required_documents: [],
    estimated_fee: UNCONFIRMED_FEE,
    estimated_deadline: UNCONFIRMED_DEADLINE,
    guidance:
      profile.employmentPlan === "employing"
        ? "Преку АВРСМ / сметководител потврдете дека пријавата М1 за задолжително социјално осигурување е уредно евидентирана во ПИОМ."
        : "Доколку не засновате нов работен однос веднаш, проверете со сметководител дали постои обврска за пријава според вашиот статус.",
    source_url: PIOM_URL,
    form_template: {
      title: "Подготвително барање за проверка на евиденција во ПИОМ",
      fields: insuranceFieldIds,
      request_text:
        "Барам проверка на евиденцијата во задолжителното пензиско и инвалидско осигурување за новооснованиот субјект и упатување доколку се потребни дополнителни обрасци.",
    },
  });

  return {
    id: "nov-biznis",
    title: `Започнување бизнис (${option.shortLabel})`,
    description: option.fullTitle,
    icon: BriefcaseBusiness,
    source_url: option.sourceUrl,
    fields,
    ordered_steps: steps,
  };
}

export function validateBusinessWizardWallet(
  profile: BusinessWizardProfile,
  wallet: CitizenWallet,
): Record<string, string> {
  return validateWallet(buildTailoredBusinessEvent(profile), wallet);
}

export function prepareTailoredBusinessForms(
  profile: BusinessWizardProfile,
  wallet: CitizenWallet,
  now = new Date(),
): { event: LifeEvent; forms: PreparedForm[] } {
  const event = buildTailoredBusinessEvent(profile);
  const forms = prepareLifeEventForms(event, wallet, now);
  return { event, forms };
}
