import { Baby, BriefcaseBusiness, ContactRound, type LucideIcon } from "lucide-react";

export type LifeEventId = "novorodence" | "nov-biznis" | "licni-dokumenti";
export type WalletField = { id: string; label: string; required: boolean; type?: "date" | "tel" | "embg" };
export type LifeEventStep = {
  id: string;
  title: string;
  institution: string;
  required_documents: string[];
  estimated_fee: string;
  estimated_deadline: string;
  guidance: string;
  source_url: string;
  form_template: { title: string; fields: string[]; request_text: string };
};
export type LifeEvent = {
  id: LifeEventId;
  title: string;
  description: string;
  icon: LucideIcon;
  source_url: string;
  fields: WalletField[];
  ordered_steps: LifeEventStep[];
};

export const CITIZEN_FIELDS: WalletField[] = [
  { id: "fullName", label: "Име и презиме", required: true },
  { id: "embg", label: "ЕМБГ", required: true, type: "embg" },
  { id: "address", label: "Адреса на живеење", required: true },
  { id: "municipality", label: "Општина", required: true },
  { id: "phone", label: "Телефон", required: true, type: "tel" },
];
const common = CITIZEN_FIELDS.map((field) => field.id);
const child = ["childName", "childBirthDate", "childBirthPlace", "childEmbg"];
const company = ["companyName", "companyAddress", "activity", "companyTaxId"];
const checkFee = "Не е потврден износ — проверете кај институцијата.";
const checkDeadline = "Не е потврден рок — проверете кај институцијата.";
const fzoSource = "https://fzo.org.mk/utvrduvane-steknuvane-na-svojstvo-na-osigureno-lice";
const crmSource = "https://www.crm.com.mk/mk/uslugi/izvrsham-upis-ili-zavrsham-obvrska/osnovaj-nov-subjekt/samostojna-registratsija-na-subjekt";

// These are preparation templates, NOT replicas of legally prescribed forms.
// Numeric facts below come from the reviewed portal excerpts (24 November 2026).
// Unknown or conditional details are explicitly marked instead of guessed.
export const LIFE_EVENTS: LifeEvent[] = [
  {
    id: "novorodence", title: "Новороденче", icon: Baby,
    description: "Од уписот на раѓање и изводот, преку ЕМБГ и здравствено осигурување, до еднократната помош за новороденче (рок: 3 месеци од раѓањето).",
    source_url: "https://uslugi.gov.mk/lifeevent/novorodenche-106",
    fields: [
      { id: "childName", label: "Име и презиме на дете", required: true },
      { id: "childBirthDate", label: "Датум на раѓање на дете", required: true, type: "date" },
      { id: "childBirthPlace", label: "Место на раѓање на дете", required: true },
      { id: "childEmbg", label: "ЕМБГ на дете (ако е доделен)", required: false, type: "embg" },
      { id: "otherParent", label: "Име и презиме на другиот родител", required: false },
      { id: "birthOrder", label: "Кое по ред живородено дете е (прво, второ...)", required: false },
      { id: "insuranceNumber", label: "ЕЗБО на осигурениот родител", required: false },
      { id: "bankAccount", label: "Трансакциска сметка на родителот (за парична помош)", required: false },
    ],
    ordered_steps: [
      {
        id: "birth-register", title: "Упис во матична книга на родени и извод", institution: "УВМК — Управа за водење на матичните книги",
        required_documents: [
          "Барање (или писмена / усна пријава на записник)",
          "Документи за идентификација на родителите",
          "Извод од матична книга на венчани (за брачна заедница)",
          "За дете родено во вонбрачна заедница: изводи од матична книга на родени за родителите и изјава за признавање татковство (ако таткото го признава при пријавувањето)",
          "Ако еден родител е странски државјанин: изјава за согласност за упис во матична книга на родени и книга на државјани",
          "За раѓање во домашни услови: лекарска потврда / пријава за раѓање од здравствена установа",
        ],
        estimated_fee: "150 ден. вкупно според порталот (100 ден. административна такса + 50 ден. за извод, ПП50 уплатници); потврдете пред уплата.",
        estimated_deadline: "Услугата се добива во рок од 15 дена од аплицирање според порталот. Дополнителен извод: 10 дена, со можност за електронски извод.",
        guidance: "При раѓање во здравствена установа, установата е должна да го пријави раѓањето. Уписот се врши во матичното подрачје на кое припаѓа здравствената установа, не нужно во вашето место на живеење. Изводот има неограничена важност. Други институции (на пр. Центарот за социјална работа) изводот го прибавуваат по службена должност, па не мора да носите копија насекаде.",
        source_url: "https://uslugi.gov.mk/service/zapishuvanje-vo-matichna-kniga-na-rodeni-1675",
        form_template: { title: "Барање за запишување во матична книга на родени", fields: [...common, ...child, "otherParent"], request_text: "Барам запишување на раѓањето на детето со наведените податоци во надлежната матична книга на родени и издавање извод, по проверка на приложените докази." },
      },
      {
        id: "child-identity", title: "Проверка на ЕМБГ и пријава на живеалиште", institution: "МВР — Министерство за внатрешни работи",
        required_documents: [], estimated_fee: checkFee, estimated_deadline: checkDeadline,
        guidance: "Матичниот број (ЕМБГ) се запишува во матичната книга на родени при уписот. По уписот проверете дали ЕМБГ е доделен и дали живеалиштето на детето е евидентирано. Не се подразбира посебна пријава во секој случај; точните докази и текот потврдете ги со МВР. Пасош за детето е одделна постапка и се вади само ако е потребен. Овој чекор е општа насока, не потврден список на барања за новороденче.",
        source_url: "https://uslugi.gov.mk/lifeevent/novorodenche-106",
        form_template: { title: "Барање за проверка на ЕМБГ и евиденција на живеалиште", fields: [...common, ...child], request_text: "Барам проверка на доделувањето на матичен број и на евиденцијата на живеалиштето на детето. Доколку е потребна дополнителна постапка, барам упатување за соодветниот образец и докази." },
      },
      {
        id: "child-insurance", title: "Здравствено осигурување на детето", institution: "ФЗО — Фонд за здравствено осигурување",
        required_documents: ["Пријава за здравствено осигурување — ЗО-1"], estimated_fee: checkFee, estimated_deadline: "ФЗО наведува 8 дена од стекнување својство на осигурено лице; потврдете го основот и почетокот на рокот.",
        guidance: "Детето се осигурува како член на семејство на осигурениот родител, па потребен е ЕЗБО на родителот. Подрачната служба го утврдува основот и дополнителните докази. Податоците за член на семејство се внесуваат во ЗО-1; подготовката подолу не го заменува тој образец. По ова изберете матичен педијатар за детето.", source_url: fzoSource,
        form_template: { title: "Барање за утврдување здравствено осигурување на дете", fields: [...common, ...child, "insuranceNumber"], request_text: "Барам утврдување на својство на осигурено лице за наведеното дете како член на семејство, доколку се исполнети законските услови. Во надлежната служба ќе ја поднесам соодветната пријава ЗО-1 и побараните докази." },
      },
      {
        id: "child-aid", title: "Еднократна парична помош за новороденче", institution: "МТСП / надлежен Центар за социјална работа",
        required_documents: [
          "Барање",
          "Лична карта (ја доставува барателот)",
          "Мајчина книшка (ја доставува барателот)",
          "Извод од матична книга на родени за детето (Центарот го прибавува по службена должност)",
          "За посвоено дете: доказ за ред на посвојување (Центарот го прибавува по службена должност)",
        ],
        estimated_fee: "На порталот не е дефиниран надоместок; тоа не потврдува нулта такса.",
        estimated_deadline: "Барањето се поднесува најдоцна 3 месеци од денот на раѓањето. Решение во рок од 30 дена од аплицирање според порталот.",
        guidance: "Правото е за прво и второ живородено дете. Услови според порталот: подносителот е државјанин на РСМ и детето е родено на територија на РСМ. Се поднесува на шалтер или во писарница на надлежниот Центар. Центарот одлучува за правото; ова не е потврда дека го исполнувате. Одделно, ако домаќинството е со низок материјален статус, проверете го правото на детски додаток во истиот Центар. Некои општини даваат и своја еднократна помош за новороденче, проверете во вашата општина.",
        source_url: "https://uslugi.gov.mk/service/Еднократна-парична-помош-за-новороденче-5457",
        form_template: { title: "Барање за еднократна парична помош за новороденче", fields: [...common, ...child, "birthOrder", "bankAccount"], request_text: "Барам да се разгледа моето право на еднократна парична помош за новороденче согласно важечките услови, по увид во потребните докази и службени евиденции." },
      },
    ],
  },
  {
    id: "nov-biznis", title: "Започнување бизнис", icon: BriefcaseBusiness,
    description: "Подготовка за ДООЕЛ, даночна евиденција и задолжително осигурување.",
    source_url: "https://uslugi.gov.mk/lifeevent/zapochnuvanje-biznis-111",
    fields: [
      { id: "companyName", label: "Назив на фирма (ДООЕЛ)", required: true },
      { id: "companyAddress", label: "Адреса на седиште", required: true },
      { id: "activity", label: "Предмет на работење / дејност", required: true },
      { id: "companyTaxId", label: "ЕДБ на фирма (ако е доделен)", required: false },
      { id: "employmentDate", label: "Датум на засновање работен однос (ако е познат)", required: false, type: "date" },
    ],
    ordered_steps: [
      {
        id: "company-register", title: "Основање ДООЕЛ", institution: "ЦРРСМ — Централен регистар",
        required_documents: ["Пријава за упис", "Акт / изјава за основање", "Документ за идентификација", "ЗП образец; други докази според начинот на основање"],
        estimated_fee: "Не е дефиниран надоместок во порталскиот извадок; проверете ја тарифата на ЦРРСМ.", estimated_deadline: "4 часа според порталскиот извадок; потврдете за конкретната пријава.",
        guidance: "Овој пакет е подготовка за ДООЕЛ, не акт за основање. За друг вид субјект и за нотарски, електронски или агентски постапки проверете ги посебните услови.",
        source_url: "https://uslugi.gov.mk/service/osnovanje-na-drushtvo-so-ogranichena-odgovornost-od-edno-lice-dooel-5026",
        form_template: { title: "Барање за подготовка на упис на ДООЕЛ", fields: [...common, ...company], request_text: "Барам упатување и обработка на пријавата за основање друштво со ограничена одговорност од едно лице со наведениот назив, седиште и дејност, со приложување на пропишаната пријава и основачки акти." },
      },
      {
        id: "company-tax", title: "Проверка на даночна регистрација", institution: "УЈП — Управа за јавни приходи",
        required_documents: [], estimated_fee: checkFee, estimated_deadline: checkDeadline,
        guidance: "Регистрацијата во ЦРРСМ е интегрирана со регистрација како даночен обврзник. Прво проверете го доделениот ЕДБ; не поднесувајте дупликат. ДДВ е одделна, условна постапка, не автоматска обврска за секој нов бизнис.", source_url: crmSource,
        form_template: { title: "Барање за проверка на даночна евиденција", fields: [...common, ...company], request_text: "Барам проверка на даночната евиденција и на даночниот број на субјектот по интегрираната регистрација преку Централниот регистар. Доколку е потребна дополнителна пријава, барам упатување кон точниот образец." },
      },
      {
        id: "company-health", title: "Пријава во здравствено осигурување", institution: "ФЗО — Фонд за здравствено осигурување",
        required_documents: ["ЗО-1 пријава", "М1 пријава за заснован работен однос (за основ работник)", "Здравствена легитимација според објавениот список за тој основ"], estimated_fee: checkFee,
        estimated_deadline: "8 дена од засновање работен однос / стекнување својство според ФЗО.",
        guidance: "Основот на осигурување зависи од статусот на лицето. Податоците за фирмата и работниот однос дополнете ги по регистрацијата со сметководителот.", source_url: fzoSource,
        form_template: { title: "Барање за здравствено осигурување по основ на работа", fields: [...common, ...company, "employmentDate"], request_text: "Барам утврдување на соодветниот основ за задолжително здравствено осигурување и обработка на пропишаната пријава, врз основа на приложените докази за работниот однос." },
      },
      {
        id: "company-pension", title: "Проверка на пензиска и инвалидска евиденција", institution: "ПИОМ — Фонд за пензиско и инвалидско осигурување",
        required_documents: [], estimated_fee: checkFee, estimated_deadline: checkDeadline,
        guidance: "Со сметководител / надлежна служба проверете дали пријавата за задолжително социјално осигурување е евидентирана. Потврдата М1/М2 не е нова пријава за вработување. Точните докази за вашиот основ не се потврдени во овој пакет.",
        source_url: "https://uslugi.gov.mk/service/izdavanje-na-izvod-od-kompјuterski-zapis-obrazec-mm-od-priјavaodјava-vo-zadolzhitelno-sociјal-5010",
        form_template: { title: "Барање за проверка на евиденција во задолжително осигурување", fields: [...common, ...company, "employmentDate"], request_text: "Барам проверка на евиденцијата во задолжителното пензиско и инвалидско осигурување врз основа на наведените податоци и упатување доколку е потребна исправка или дополнителна пријава." },
      },
    ],
  },
  {
    id: "licni-dokumenti", title: "Обнова на лични документи", icon: ContactRound,
    description: "Редовна замена на лична карта, пасош и возачка дозвола во МВР.",
    source_url: "https://uslugi.gov.mk/service/Замена-на-лична-карта-поради-истечен-рок-на-важење-(редовна-замена)-5225",
    fields: [
      { id: "identityNumber", label: "Број на стара лична карта", required: false },
      { id: "passportNumber", label: "Број на стар пасош", required: false },
      { id: "drivingNumber", label: "Број на стара возачка дозвола", required: false },
    ],
    ordered_steps: [
      {
        id: "renew-identity", title: "Редовна замена на лична карта", institution: "МВР — управни служби",
        required_documents: ["Барање", "Стара лична карта на увид"], estimated_fee: "310 ден. според порталот; потврдете пред уплата.", estimated_deadline: "15 дена од аплицирање според порталот.",
        guidance: "Порталот наведува поднесување најдоцна 30 дена пред истекот. За изгубен документ или промена на податоци важи друга постапка. Закажете термин за фотографирање.",
        source_url: "https://uslugi.gov.mk/service/Замена-на-лична-карта-поради-истечен-рок-на-важење-(редовна-замена)-5225",
        form_template: { title: "Барање за редовна замена на лична карта", fields: [...common, "identityNumber"], request_text: "Барам издавање нова лична карта поради истек на рокот на важност на претходната, со проверка на податоците и приложување на старата лична карта на увид." },
      },
      {
        id: "renew-passport", title: "Редовна замена на пасош", institution: "МВР — управни служби",
        required_documents: ["Барање", "Важечка лична карта / друга јавна исправа за идентификација", "Стар пасош"],
        estimated_fee: "Зависи од возраст и редовна / итна постапка — проверете го соодветниот износ.", estimated_deadline: "15 дена за објавената редовна постапка; итната се проверува посебно.",
        guidance: "Закажете термин и изберете соодветна целна група на порталот. Таксата не е иста за сите возрасти и постапки.",
        source_url: "https://uslugi.gov.mk/service/Издавање-на-пасош-(редовна-замена)-5200",
        form_template: { title: "Барање за редовна замена на пасош", fields: [...common, "passportNumber"], request_text: "Барам издавање нова патна исправа во редовна постапка поради истек на важност на претходниот пасош, со приложување на потребните докази за идентификација." },
      },
      {
        id: "renew-driving", title: "Замена на возачка дозвола", institution: "МВР — управни служби",
        required_documents: ["Барање", "Важечка лична карта на увид", "Претходна возачка дозвола"], estimated_fee: "580 ден. за објавената редовна постапка; потврдете пред уплата.", estimated_deadline: "15 дена од аплицирање според порталот.",
        guidance: "Дополнителни докази зависат од категоријата и личните околности; потврдете дали е потребно лекарско уверение. Овој пакет не е за прва или странска дозвола.",
        source_url: "https://uslugi.gov.mk/service/Замена-на-возачка-дозвола-(поради-измината-важност)-5213",
        form_template: { title: "Барање за замена на возачка дозвола", fields: [...common, "drivingNumber"], request_text: "Барам замена на возачката дозвола поради измината важност, по проверка на исполнетоста на условите за соодветната категорија." },
      },
    ],
  },
];

export function getLifeEvent(id: unknown): LifeEvent | undefined {
  return LIFE_EVENTS.find((event) => event.id === id);
}