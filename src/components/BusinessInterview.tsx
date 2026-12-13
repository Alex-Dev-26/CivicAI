import { useEffect, useRef, useState } from "react";
import { Info, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { BusinessEntityType } from "@/lib/business-wizard";
import type { CitizenProfileData } from "@/lib/citizen-profile";

type Question = { key: keyof CitizenProfileData; ask: string; info: string; example: string };

/** Scripted questions: no AI call, so the answers never leave the browser. */
export function businessQuestions(entityType: BusinessEntityType): Question[] {
  const company = entityType !== "tp";
  const all: (Question | false)[] = [
    { key: "companyName", ask: "Како ќе се вика фирмата?", info: "Фирмата е официјалното име под кое работи друштвото. Кај ДООЕЛ, ДОО и ПДОО името ја содржи и соодветната ознака (ЗТД чл. 169).", example: "Златно Класје" },
    { key: "fullName", ask: "Кое е вашето име и презиме?", info: "Името на основачот, како што стои во личната карта. Се внесува во пријавата и во основачките акти.", example: "Име Презиме" },
    { key: "citizenship", ask: "Кое е вашето државјанство?", info: "Основачкиот акт го наведува државјанството на содружникот (ЗТД чл. 171).", example: "Република Северна Македонија" },
    { key: "embg", ask: "Кој е вашиот ЕМБГ?", info: "13-цифрениот матичен број од личната карта. Останува само во вашиот прелистувач и не се испраќа на AI.", example: "13 цифри" },
    { key: "idCardNumber", ask: "Кој е бројот на вашата лична карта?", info: "Бројот на личната карта или пасошот се наведува во изјавата за основање (ЗТД чл. 171).", example: "A1234567" },
    { key: "address", ask: "Каде живеете? (улица и број)", info: "Местото на живеење на основачот се наведува во основачкиот акт.", example: "Ул. Македонија 14" },
    { key: "city", ask: "Во кој град живеете?", info: "Градот од вашата адреса на живеење.", example: "Скопје" },
    { key: "phone", ask: "Кој е вашиот телефонски број?", info: "За контакт во врска со пријавата.", example: "070 000 000" },
    { key: "email", ask: "Која е вашата е-пошта?", info: "Се внесува во пријавата за контакт.", example: "ime@primer.mk" },
    { key: "companyAddress", ask: "Која е адресата на седиштето на фирмата?", info: "Седиштето е адресата на која фирмата е регистрирана. Може да се разликува од адресата на живеење.", example: "Ул. Орце Николов 118" },
    { key: "companyMunicipality", ask: "Во која општина е седиштето?", info: "Општината на адресата на седиштето.", example: "Центар" },
    { key: "companyCity", ask: "Во кој град е седиштето?", info: "Градот на адресата на седиштето.", example: "Скопје" },
    { key: "activity", ask: "Која ќе биде главната дејност?", info: "Приоритетната дејност се запишува во регистарот. Покрај неа, општата клаузула дозволува и други дејности.", example: "Производство на леб" },
    { key: "nkdCode", ask: "Која е шифрата на дејноста (НКД)?", info: "Четирицифрена шифра од Националната класификација на дејности, на пример 10.71 за леб и свежи печива.", example: "10.71" },
    company && { key: "foundingCapital", ask: "Колкава ќе биде основната главнина (во евра)?", info: entityType === "pdoo" ? "Кај ПДОО најмалку 1 евро во денарска противвредност, уплатен пред пријавата (ЗТД чл. 172-а)." : "Најмалку 5.000 евра во денарска противвредност, делив со 100 (ЗТД чл. 172). Паричниот влог може да се уплати до една година по уписот (чл. 186).", example: "5.000" },
    entityType === "doo" && { key: "member1Contribution", ask: "Колкав е вашиот влог (во евра)?", info: "Најмалку 100 евра и делив со 100 (ЗТД чл. 174). Двата влога заедно ја даваат основната главнина.", example: "2.500" },
    entityType === "doo" && { key: "member2Contribution", ask: "Колкав е влогот на вториот содружник (во евра)?", info: "Најмалку 100 евра и делив со 100 (ЗТД чл. 174).", example: "2.500" },
    { key: "bankName", ask: "Во која банка ќе ја отворите сметката?", info: "Банката кај која фирмата ќе има трансакциска сметка.", example: "Комерцијална банка" },
    company && { key: "managerName", ask: "Кој ќе биде управител?", info: "Управителот ја застапува фирмата. Мора да е деловно способно физичко лице (ЗТД чл. 231). Ако сте вие, внесете го вашето име.", example: "Име Презиме" },
    entityType === "doo" && { key: "coFounderName", ask: "Кој е вториот содружник?", info: "ДОО има двајца или повеќе содружници.", example: "Име Презиме" },
    entityType === "doo" && { key: "coFounderEmbg", ask: "Кој е ЕМБГ на вториот содружник?", info: "Потребен е за договорот за основање. Не се испраќа на AI.", example: "13 цифри" },
  ];
  return all.filter((q): q is Question => Boolean(q));
}

export function BusinessInterview({
  entityType,
  step,
  values,
  onStep,
  onAnswer,
}: {
  entityType: BusinessEntityType;
  step: number;
  values: Partial<CitizenProfileData>;
  onStep: (step: number) => void;
  onAnswer: (key: keyof CitizenProfileData, value: string) => void;
}) {
  const questions = businessQuestions(entityType);
  const current = questions[step];
  const [draft, setDraft] = useState("");
  const [infoOpen, setInfoOpen] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraft("");
    setInfoOpen(false);
    endRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [step]);

  return (
    <section aria-label="Прашања за документите" className="space-y-2 text-xs">
      {questions.slice(Math.max(0, step - 3), step).map((q) => (
        <div key={q.key} className="space-y-1">
          <p className="text-muted-foreground">{q.ask}</p>
          <p className="ml-auto w-fit max-w-[85%] rounded-2xl bg-primary px-3 py-1.5 text-primary-foreground">
            {values[q.key] || "Прескокнато"}
          </p>
        </div>
      ))}
      {current ? (
        <div className="space-y-2 rounded-2xl border border-primary/25 bg-interaction p-3">
          <div className="flex items-start gap-2">
            <p className="min-w-0 flex-1 font-semibold text-foreground">{current.ask}</p>
            <button
              type="button"
              aria-label="Објаснување на прашањето"
              aria-expanded={infoOpen}
              onClick={() => setInfoOpen((open) => !open)}
              className="cursor-pointer text-primary"
            >
              <Info className="h-4 w-4" />
            </button>
          </div>
          {infoOpen && <p className="rounded-lg bg-card p-2 leading-relaxed text-muted-foreground">{current.info}</p>}
          <form
            className="flex gap-1"
            onSubmit={(event) => {
              event.preventDefault();
              if (!draft.trim()) return;
              let answer = draft.trim();
              // The money questions ask for euros, so a bare number gets the currency.
              if (current.key === "foundingCapital") onAnswer("capitalCurrency", "евра");
              if (current.key.endsWith("Contribution") && /^[\d. ,]+$/.test(answer)) answer += " евра";
              onAnswer(current.key, answer);
              onStep(step + 1);
            }}
          >
            <Input
              aria-label={current.ask}
              placeholder={current.example}
              value={draft}
              maxLength={200}
              onChange={(event) => setDraft(event.target.value)}
              className="h-8 rounded-full bg-card text-xs"
            />
            <Button type="submit" size="icon" aria-label="Внеси одговор" className="h-8 w-8 shrink-0 rounded-full">
              <Send className="h-3.5 w-3.5" />
            </Button>
          </form>
          <div className="flex justify-between text-[11px] text-muted-foreground">
            <span>Прашање {step + 1} од {questions.length}</span>
            <span className="flex gap-3">
              {step > 0 && (
                <button type="button" className="cursor-pointer underline" onClick={() => onStep(step - 1)}>Назад</button>
              )}
              <button type="button" className="cursor-pointer underline" onClick={() => onStep(step + 1)}>Прескокни</button>
            </span>
          </div>
        </div>
      ) : (
        <p className="rounded-2xl border border-success/30 bg-success/10 p-3 text-foreground">
          Готово. Проверете ги документите, а потоа „Експортирај“.{" "}
          <button type="button" className="cursor-pointer underline" onClick={() => onStep(0)}>Од почеток</button>
        </p>
      )}
      <div ref={endRef} />
    </section>
  );
}
