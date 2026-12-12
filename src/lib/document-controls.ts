import type { BusinessEntityType } from "@/lib/business-wizard";

const EXCLUSIVE_GROUPS = [
  ["po-auth-founder", "po-auth-agent"],
  [
    "po-type-tp",
    "po-type-dooel",
    "po-type-doo",
    "po-type-pdoo",
    "po-type-ad",
    "po-type-jtd",
    "po-type-kd",
    "po-type-branch",
    "po-type-other",
  ],
  ["ddv-voluntary", "ddv-mandatory"],
];

export function getExclusiveDocumentGroup(key: string) {
  return EXCLUSIVE_GROUPS.find((group) => group.includes(key));
}

export function updateDocumentChoice(values: Record<string, boolean>, key: string, checked: boolean) {
  const group = getExclusiveDocumentGroup(key);
  if (!group) return { ...values, [key]: checked };
  return { ...values, ...Object.fromEntries(group.map((item) => [item, item === key])) };
}

export function entityForDocumentChoice(key: string): BusinessEntityType | undefined {
  if (key === "po-type-tp") return "tp";
  if (key === "po-type-dooel") return "dooel";
  if (key === "po-type-doo") return "doo";
  if (key === "po-type-pdoo") return "pdoo";
  return undefined;
}
