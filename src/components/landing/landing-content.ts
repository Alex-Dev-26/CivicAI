/** All landing page copy lives here, so it can be edited without touching the layout. */
import {
  Baby,
  BriefcaseBusiness,
  Download,
  MessageCircle,
  PenLine,
  ScanFace,
  ShieldCheck,
  SlidersHorizontal,
  type LucideIcon,
} from "lucide-react";

export const NAV_LINKS = [
  { href: "#kako", label: "Како работи" },
  { href: "#odgovori", label: "Одговори" },
  { href: "#vodichi", label: "Водичи" },
  { href: "#privatnost", label: "Приватност" },
];

export const STEPS: { icon: LucideIcon; title: string; text: string; tags?: string[] }[] = [
  {
    icon: MessageCircle,
    title: "Кажи што ти треба",
    text: "Напиши, кажи гласно или прикачи слика од документ. Пред да зачува податок, CivicAI те прашува.",
    tags: ["Текст", "Глас", "Слика"],
  },
  {
    icon: PenLine,
    title: "Документите се пополнуваат",
    text: "CivicAI предлага полиња од твојот профил. Со еден клик се внесуваат, а ти проверуваш и менуваш.",
  },
  {
    icon: Download,
    title: "Преземи и поднеси",
    text: "Зачувај ги како PDF и однеси ги во институцијата. CivicAI не поднесува ништо наместо тебе.",
  },
];

export const ANSWER_POINTS = [
  "Нумерирани извори што можеш да ги отвориш и провериш",
  "Дополнителна проверка кај ризични одговори",
  "Кога рок или такса не се потврдени, тоа јасно пишува",
];

export const GUIDES: { icon: LucideIcon; title: string; text: string; items: string[] }[] = [
  {
    icon: Baby,
    title: "Новороденче",
    text: "Од раѓањето до првите права на семејството.",
    items: [
      "Извод од матична книга на родени",
      "Еднократна помош за новороденче",
      "Надоместок на плата за вработен родител",
    ],
  },
  {
    icon: BriefcaseBusiness,
    title: "Започнување бизнис",
    text: "Според видот на субјектот и дејноста.",
    items: ["Образец ПО за ЦРРСМ", "Акти и изјави според ЗТД", "ДДВ-01 и секторски барања"],
  },
];

export const PRIVACY_POINTS: { icon: LucideIcon; title: string; text: string }[] = [
  {
    icon: ScanFace,
    title: "Личните броеви се маскираат",
    text: "ЕМБГ, телефон, е-пошта и сметка што ќе ги напишеш во разговорот се заменуваат со ознаки пред да стигнат до ВИ.",
  },
  {
    icon: ShieldCheck,
    title: "Зачуваниот профил е шифриран",
    text: "Кога ќе се најавиш, профилот се шифрира со AES-256-GCM во прелистувачот пред да се зачува.",
  },
  {
    icon: SlidersHorizontal,
    title: "Ти одлучуваш",
    text: "Ништо не се додава во профилот без твоја потврда, а секој податок можеш да го избришеш.",
  },
];
