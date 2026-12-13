import type { CitizenProfileData } from "@/lib/citizen-profile";

/**
 * Verbatim official Macedonian texts for the business registration packet.
 * DO NOT rewrite, shorten, fix typos in, or add clauses to TEXT_A, TEXT_B, TEXT_C, or TEXT_D.
 */

export const TEXT_A_IZJAVA_OSNOVANJE_DOOEL = `Врз основа на одредбите од Законот за трговски друштва, член 166,169,170,171,172,176,177 (Службен весник на Р.М. бр. 28/04, 84/05, 25/07, 87/08, 42/10, 48/10, 24/11, 166/12, 70/13, 199/13, 120/13, 187/13, 38/14 и 41/14) основачот на ден {date} година ja даде следната:

ИЗЈАВА

ЗА ОСНОВАЊЕ НА ДРУШТВО СО ОГРАНИЧЕНА ОДГОВОРНОСТ

Член 1

Со оваа изјава се основа трговско друштво како друштво со ограничена одговорност основано од едно лице-ДООЕЛ, а во согласност со Законот за трговски друштва.

Член 2

Трговското друштво (во натамошниот текст – Друштвото) го основа {founder_name} државјанин на {founder_citizenship} со ЕМБГ {founder_embg} и лична карта број {founder_id_card}, со постојано место на живеење на {founder_address}.

Член 3

Друштвото ќе работи под фирмата:

{firm_name}

Скратен назив на друштвото ќе биде:

{firm_short_name}

Член 4

Седиштето на друштвото е на улица {seat_address}.

Член 5

Согласно Законот како предмет на работење се запишува:

ОПШТА КЛАУЗУЛА ЗА БИЗНИС

Приоритетна дејност/Главна приходна шифра е:

{activity}

Друштвото ќе ги обавува сите дејности во надворешниот промет.

Член 6

Друштвото се основа на неопределено време, се додека постојат оправдани економски услови за обавување на дејностите за кои е регистрирано.

Член 7

Основната главнина на друштвото е паричен влог и изнесува {capital_amount} во денарска противвредност според средниот курс на Народната банка на Република Северна Македонија на денот на уплатата. Влогот не се уплатува пред поднесувањето на пријавата за упис, а основачот ќе го уплати во целост во рок од една година од денот на објавувањето на уписот на основањето на Друштвото.

Член 8

Со друштвото управува управител.

За вршење на функцијата управител на друштвото се именува лицето {manager_name} државјанин на {manager_citizenship} со ЕМБГ {manager_embg} и лична карта број {manager_id_card}, со постојано место на живеење на {manager_address}.

Управителот се именува на неопределено време, без ограничување во правниот промет. Управителот го застапува и претставува друштвото.

Член 9

Друштвото се стекнува со статус на правно лице на денот на уписот во трговскиот регистар.

Во правниот промет со трети лица основачот одговара во висина на основачкиот влог.

Во правниот промет со трети лица истапува во свое име и за своја сметка.

За обврските сторени во правниот промет со трети лица друштвото одговара со сиот свој имот.

Член 10

Основачот го основа друштвото и го вложува својот основачки влог заради остварување на добивка. Приходите и расходите на друштвото се утврдуваат согласно позитивните норми и прописи.

Добивката се утврдува со периодична и годишна пртесметка, а добивката во смисла на оваа изјава е дел кој ќе преостане откако ќе се намират расходите и платите.

Обврската за покривање на загубата се намирува од трајниот влог на основачот.

Доколку главницата се намали под законскиот минимум, основачот е должен да ја надомести со нови вложувања во предмети или пари.

Член 11

Друштвото може да престане во следните случаеви:

1.  Со истекот на рокот за кој е основано;

2.  Со одлука на содружникот;

3.  Со Ликвидација;

4.  Со одлука на регистарскиот орган;

5.  Со одлука за припојување со друго друштво, односно поделба;

6.  Со спроведување на стечај;

7.  Во други случаеви предвидени со закон.

Член 12

Сите измени на оваа изјава до кои би дошло во текот на работата на друштвото ќе се вршат согласно Законот за трговски друштва, а одлуките ги донесува основачот на друштвото.

Вработените во друштвото своите права ги остваруваат согласно законот и колективниот договор. Со други акти на друштвото ќе се утврдат обврските и правата од работниот однос на вработените во друштвото.

Член 13

Оваа изјава влегува во сила со денот на нејзиното одобрување од надлежниот орган, а ќе се применува по завршувањето на постапката за упис на друштвото во трговскиот регистар.

{city}, {date}

Основач

_________________

{founder_name}`;

/** ПДОО capital must be paid in full before registration (ЗТД чл. 172-а). */
export function foundingStatementTemplate(entityType: string) {
  return entityType === "pdoo"
    ? TEXT_A_IZJAVA_OSNOVANJE_DOOEL.replace(
        /Влогот не се уплатува пред[^\n]*?основањето на Друштвото\./,
        "Влогот се уплаќа во целост пред поднесувањето на пријавата за упис.",
      )
    : TEXT_A_IZJAVA_OSNOVANJE_DOOEL;
}

export const TEXT_B_IZJAVA_OSNOVAC_29_32 = `Врз основа на член 29 и 32 од Законот за трговски друштва (Службен весник на Р.М. бр. 28/04, 84/05, 25/07, 87/08, 42/10, 48/10, 24/11, 166/12, 70/13, 199/13, 120/13, 187/13, 38/14 и 41/14) основачот на {firm_name} од {city}:

{founder_name} државјанин на {founder_citizenship} со ЕМБГ {founder_embg} и лична карта број {founder_id_card}, со постојано место на живеење на {founder_address}

на ден {date} година ја даде следната:

ИЗЈАВА

Јас, долупотпишаниот основач {founder_name} под полна морална, материјална и кривична одговорност изјавувам дека:

1.  Согласно член 29 од Законот за трговските друштва (Службен весник на Р.М. бр. 28/04, 84/05, 25/07, 87/08, 42/10, 48/10, 24/11, 166/12, 70/13, 199/13, 120/13, 187/13, 38/14 и 41/14) не постои некое од ограничувањата од овој член или друго ограничување пропишано со овој или друг закон за да го основам {firm_name}.

2.  Согласно член 32 од Законот за трговските друштва, во постапката за основање на друштво преземени се следните дејствија:

-   Дадена е изјава согласно член 29 од Законот за трговските друштва дека не постојат ограничувања и пречки за основање на Друштвото;

-   Подготвена е пријава за упис на друштвото во Трговскиот регистар;

-   Податоците содржани во Пријавата за упис, како и прилозите (исправите и доказите) кои што ги поднесувам кон пријавата за упис на основање на друштвото се вистинити и се во согласност со закон;

-   Друштвото се основа во согласност со закон.

Основачи

_________________

{founder_name}`;

export const TEXT_C_IZJAVA_UPRAVITEL_32_183 = `Врз основа на член 32 и 183 од Законот за трговски друштва (Службен весник на Р.М. бр. 28/04, 84/05, 25/07, 87/08, 42/10, 48/10, 24/11, 166/12, 70/13, 199/13, 120/13, 187/13, 38/14 и 41/14), лицето

{manager_name} државјанин на {manager_citizenship} со ЕМБГ {manager_embg} и лична карта број {manager_id_card}, со постојано место на живеење на {manager_address}, како управител на {firm_name},

на ден {date} ја даде следната:

ИЗЈАВА

Јас, долупотпишаниот управител {manager_name} под полна морална, материјална и кривична одговорност изјавувам дека:

Согласно член 32 од Законот за трговските друштва, во постапката за основање на друштво преземени се следните дејствија:

-   Дадена е изјава согласно член 29 од Законот за трговските друштва дека не постојат ограничувања и пречки за основање на Друштвото.

-   Подготвена е пријава за упис на друштвото во трговскиот регистар

-   Податоците содржани во Пријавата за упис, како и прилозите (исправите и доказите) кои што ги поднесуваме кон пријавата за упис на основање на друштвото се вистинити и се во согласност со закон.

-   Друштвото се основа во согласност со закон.

Согласно член 183 од Законот за трговските друштва го прифаќам именувањето на управител.

Управител

___________________

{manager_name}`;

export const TEXT_D_DOGOVOR_OSNOVANJE_DOO = `Во согласност со член 171 од Законот за трговските друштва, содружниците на Друштвото {firm_name} ДОО Скопје, со седиште на ул. {seat_street} бр. {seat_street_no} – Скопје:
1. {member1_name} од Скопје, со живеалиште на ул. {member1_street} бр. {member1_street_no} – Скопје и ЕМБГ
{member1_embg}, и
2. {member2_name} од Скопје, со живеалиште на ул. {member2_street} бр. {member2_street_no} – Скопје и ЕМБГ
{member2_embg},
На ден {date} година го потпишаа следниот:
ДОГОВОР ЗА ОСНОВАЊЕ
на
Друштвото {firm_name}, ДОО Скопје
I ОСНОВНИ ОДРЕДБИ
Член 1
Со овој договор се основа трговско друштво како друштво со ограничена одговорност.
II СОДРУЖНИЦИ
Член 2
Содружници на Друштвото {firm_name}, ДОО Скопје се:
1. {member1_name} од Скопје, со живеалиште на ул. {member1_street} бр. {member1_street_no} – Скопје и ЕМБГ
{member1_embg}, и
2. {member2_name} од Скопје, со живеалиште на ул. {member2_street} бр. {member2_street_no} – Скопје и ЕМБГ
{member2_embg},
III НАЗИВ И СЕДИШТЕ
Член 3
Називот на Друштвото ќе биде:
Друштво {firm_name}, ДОО Скопје
Скратениот назив на Друштвото ќе биде:
{firm_short_name}, ДОО Скопје
Во надворешниот промет, друштвото ќе истапува под своето име на англиски јазик и латинично писмо:
Company {firm_name_latin}, LLC Skopje
Скратениот назив на англиски јазик со латинично писмо ќе гласи:
{firm_name_latin}, LLC Skopje
Член 4
Регистрираното седиште на Друштвото ќе биде во Скопје, на ул. {seat_street} бр. {seat_street_no} – Скопје.
IV ДЕЈНОСТ НА ДРУШТВОТО
Член 5
Трговското друштво, во внатрешниот промет, ќе ги врши сите дејности според НКД, додека за дејностите за кои е потребна согласност, дозвола или друг акт на државен или на друг надлежен орган друштвото дополнително ќе ја побара.
Трговското друштво ќе ги врши евидентираните дејности во надворешниот трговски промет.
Претежната дејност на Друштвото ќе биде:
{activity}
V ВРЕМЕТРАЕЊЕ НА ДРУШТВОТО
Член 6
Друштвото се основа на неопределено време.
VI ОСНОВНА ГЛАВНИНА И ВИСИНА НА ОСНОВАЧКИ ВЛОГ
Член 7
Основната главнина на друштвото изнесува {capital_amount}, како паричен влог на содружниците и тоа:
Паричен влог од {member1_contribution}, кој кореспондира со {member1_percent} % од основната главнина на друштвото, како паричен влог на содружникот {member1_name} од Скопје, со живеалиште на ул. {member1_street} бр.
{member1_street_no} – Скопје и ЕМБГ {member1_embg}, и Паричен влог од {member2_contribution}, кој кореспондира со {member2_percent} % од основната главнина на друштвото, како паричен влог на содружникот {member2_name} од Скопје, со живеалиште на ул. {member2_street} бр.
{member2_street_no} – Скопје и ЕМБГ {member2_embg}, Основачките влогови на содружниците ќе бидат уплатени од страна на основачите во една од комерцијалните банки во Република Македонија, најдоцна во рок од една година од основањето на друштвото.
Член 8
Содружниците можат да ја зголемат основната главнина врз основа на донесена одлука. Зголемувањето на основната главнина може да биде извршено со преземање на нов основачки влог во пари, предмети или права.
VII РАСПРЕДЕЛБА НА ДОБИВКАТА И ПОКРИВАЊЕ НА ЗАГУБИТЕ
Член 9
По намирување на сите долгувања по сите основи кон државата и државните фондови, остатокот од приходот на Друштвото претставува добивка со која располагаат содружниците во целост.
Член 10
Секој од содружниците е одговорен за евентуалните загуби кои би се појавиле во текот на работата на Друштвото до износот на неговиот влог во основната главнина на Друштвото.
VIII РАКОВОДНИ ОРГАНИ
Управител на Друштвото
Член 11
Собирот на содружници го назначува и отповикува управителот од функцијата со донесување на одлука.
Со одлуката, Собирот на содружници може да назначи или отповика еден или повеќе управители, како и да ги уреди нивните овластувања во поглед на застапувањето и склучувањето правни работи со трети лица во внатрешниот и надворешниот промет.
Назначениот управител ќе го претставува и застапува Друштвото во односите со трети лица и ќе ги извршува сите обврски и ќе дејствува во сите околности во име и за сметка на Друштвото и целосно и лично ќе биде одговорен пред содружниците и сите овластени институции и органи во Република Македонија.
Член 12
Управителот ќе ги извршува сите акти и дејствија во управувањето во интерес на Друштвото и ќе ги извршува своите должности совесно и во интерес на исполнувањето на целите на Друштвото, согласно Законите и актите на друштвото.
Управителот е лично одговорен кон Друштвото, неговите содружници и кон трети лица за својата работа и ако не се придржува кон одредбите на законот и другите прописи, како и за штетата која може да настане во врска со управувањето на Друштво.
Член 13
Управителот ќе ги извршува своите функции во согласност со неговите овластувања при склучување на договори и превземање активности во правниот промет со трети лица.
Управителот е должен да се осигура трговските книги да се водат уредно и во согласност со законот, тој е обврзан да ги информира содружниците за работењето на Друштвото и да обебеди пристап до трговските книги, документите и правните акти на Друштвото за кој било овластен застапник на содружниците.
Управителот поднесува писмен извештај за својата работа еднаш годишно, како и план со подготвен елаборат за наредната година. Управителот ќе поднесува почести извештаи на барање на Собирот на содружници.
Управителот ќе го подготвува извештајот за управувањето со Друштвото и годишните финансиски извештаи и ќе ги поднесува до Собиот на содружници на крајот од деловната година.
Член 14
Управителот ќе врши и други должности во врска со управувањето со Друштвото предвидени со законот, Договорот и другите правни документи на Друштвото.
Управителот на Друштвото ќе ги врши и превзема сите дејствија и активности поврзани со работните односи, вклучувајќи но не ограничувајќи се на вработувaње, права и обврски на работниците, работни позиции и сл.
Управителот може да биде разрешен со одлука на содружниците.
Член 15
За управители со неограничени овластувања во внатрешниот и надворешниот промет на Друштвото {firm_name}, ДОО Скопје, се назначуваат:
1. {manager1_name} од Скопје, со живеалиште на ул. {manager1_street} бр. {manager1_street_no} – Скопје и ЕМБГ {manager1_embg}, по занимање {manager1_occupation} и
2. {manager2_name} од Скопје, со живеалиште на ул. {manager2_street} бр. {manager2_street_no} – Скопје и ЕМБГ {manager2_embg}, по занимање {manager2_occupation}.
Секој од управителите ќе ја врши својата функција без ограничувања во внатрешниот и надворешниот промет.
Секој од управителите ќе биде овластен самостојно да го застапува и претставува Друштвото, како и да дејствува во сите околности без ограничувања.
Секој од управителите ќе биде овластен самостојно да потпишува документи во име и за сметка на друштвото, без потреба од присуство и потпис на другиот управител.
Член 16
На барање на било кој од содружниците, Управителот ќе издаде информација за работењето на Друштвото и ќе обезбеди пристап до трговските книги, документи и други акти на Друштвото.
Управителот е лично одговорен кон Друштвото и трети лица за работењето спротивно на одредбите на законот и другите прописи, за непочитување на договорот како и за грешките кои ги направил во управувањето со друштвото.
IX ПРАВА И ОБВРСКИ НА СОБИРОТ НА СОДРУЖНИЦИ
Член 17
Собирот на содружници ги носи сите одлуки кои се неопходни за работењето на Друштвото.
Управителот на Друштвото води Книга на одлуки донесени од страна на Собирот на содружници.
Член 18
Собирот на содружници:
1. ги разгледува и усвојува годишната сметка и годишниот извештај и одлучува за распределба на добивката и покривањето на загубите;
2. го именува и разрешува управителот;
3. донесува одлука за вршење на контрола над работењето на друштвото и именува ревизори;
4. го застапува друштвото во судските постапки против управителот;
5. го одобрува земањето или доделувањето на заеми, хипотеки или залози;
6. ги одобрува договорите кои Друштвото ги склучува со својот управител или неговите блиски роднини, освен ако овие договори се сметаат за тековно вршење на дејностите на Друштвото;
7. одлучува за зголемувањето и намалувањето на основната главнина на Друштвото;
8. одлучува за реорганизацијата на Друштвото, за соединувања, преземања и поделби на Друштвото, за основање на нови друштва во земјата и во странство, назначување на ликвидатори и општо за сите статусни промени на Друштвото;
9. донесува Правилник за систематизација на работните места, и
10. одлучува за авансна распределба на добивката на Друштвото.
Собирот на содружници врши и други дејности утврдени со Законот за трговски друштва и другите закони кои се на сила во Република Македонија.
Член 19
Целокупната добивка на друштвото по завршната сметка им припаѓа на содружниците и истите слободно располагаат со неа, a истата може да се користи за:
зголемување на основната главнина; за дивиденда (надомест на вложувачот); за набавка на основни средства и друго.
Член 20
Содружниците не одговараат за обврските на друштвото преземени во правниот промет со трети лица, а ризикот го сносат до висина на вложените средства во друштвото.
Х ИЗМЕНИ И ДОПОЛНУВАЊА НА ДОГОВОРОТ ЗА ОСНОВАЊЕ
Член 21
Измена на овој Договор за основање се врши со одлука на содружниците донесена во согласност со закон.
Измените на договорот за основање имаат правно дејство од моментот на нивниот упис во трговскиот регистар.
ХI ПРЕСТАНОК И ЛИКВИДАЦИЈА НА ДРУШТВОТО
Член 22
Друштвото престанува да постои со одлука на содружниците, со одлука за спојување со друго друштво односно поделба, со судска одлука и во други случаи определени со закон.
Содружниците одлучуваат за начинот на извршување на ликвидацијата и за назначувањето на ликвидатор.
Ликвидаторот е должен да направи попис на активата на Друштвото, да го подготви билансот и да го објави како што е пропишано со законот. Ликвидаторот ја има истата должност на крајот на секоја деловна година, во случај ликвидационите активности да се пролонгираат.
Ликвидаторот ќе го претставува друштвото пред суд и во вонсудските постапки, ќе го стави својот потпис на било кој документ под следното: име на друштвото, додавајќи ги зборовите „во ликвидација“. Тој е должен да ги спроведе неизвршените тековни активности на Друштвото совесно и да го предаде остатокот од ликвидационата маса на содружниците.
XII ПРАВЕН СТАТУС НА ДРУШТВОТО
Член 23
Друштвото има статус на правно лице од моментот на запишување во трговскиот регистар.
Друштвото ќе дејствува во свое име и за своја сметка во односите со трети лица.
Друштвото е одговорно до износот на неговите вкупни средства за обврските кон трети лица во правните односи.
XIII ОСТАНАТИ ОДРЕДБИ
Член 24
Овој Договор за основање стапува на сила со денот на неговото потпишување од страна на содружниците, а ќе се применува по завршувањето на постапката за упис во трговскиот регистар кој се води во Централниот регистар на Република Македонија.
Содружници:
_________________
{member1_name}
_________________
{member2_name}`;

export type LegalTokenMeta = {
  fieldKey: keyof CitizenProfileData;
  secondaryFieldKey?: keyof CitizenProfileData;
  label: string;
  placeholder: string;
  minCh?: number;
};

export const LEGAL_TOKEN_MAP: Record<string, LegalTokenMeta> = {
  date: { fieldKey: "docDate", label: "Датум на актот", placeholder: "дд.мм.гггг", minCh: 11 },
  city: { fieldKey: "companyCity", label: "Место (град)", placeholder: "Град", minCh: 8 },
  founder_name: {
    fieldKey: "fullName",
    secondaryFieldKey: "coFounderName",
    label: "Име и презиме на основач",
    placeholder: "Име и презиме",
    minCh: 16,
  },
  founder_citizenship: {
    fieldKey: "citizenship",
    secondaryFieldKey: "coFounderCitizenship",
    label: "Државјанство на основач",
    placeholder: "Државјанство",
    minCh: 16,
  },
  founder_embg: {
    fieldKey: "embg",
    secondaryFieldKey: "coFounderEmbg",
    label: "ЕМБГ на основач",
    placeholder: "13 цифри",
    minCh: 14,
  },
  founder_id_card: {
    fieldKey: "idCardNumber",
    secondaryFieldKey: "coFounderIdCard",
    label: "Број на лична карта на основач",
    placeholder: "Бр. лична карта",
    minCh: 10,
  },
  founder_address: {
    fieldKey: "address",
    secondaryFieldKey: "coFounderAddress",
    label: "Адреса на живеење на основач",
    placeholder: "Адреса на живеење",
    minCh: 20,
  },
  firm_name: { fieldKey: "companyName", label: "Назив на друштвото", placeholder: "Назив на друштвото", minCh: 16 },
  firm_short_name: { fieldKey: "shortName", label: "Скратен назив", placeholder: "Скратен назив", minCh: 14 },
  firm_name_latin: {
    fieldKey: "companyNameLatin",
    label: "Назив на латиница",
    placeholder: "Name in Latin",
    minCh: 14,
  },
  seat_address: { fieldKey: "companyAddress", label: "Адреса на седиште", placeholder: "Улица и број, место", minCh: 20 },
  seat_street: { fieldKey: "companyStreet", label: "Улица на седиште", placeholder: "Улица", minCh: 14 },
  seat_street_no: { fieldKey: "companyHouseNumber", label: "Број на седиште", placeholder: "Бр.", minCh: 4 },
  activity: { fieldKey: "activity", label: "Приоритетна дејност", placeholder: "Опис на претежна дејност", minCh: 24 },
  manager_name: {
    fieldKey: "managerName",
    secondaryFieldKey: "manager2Name",
    label: "Име и презиме на управител",
    placeholder: "Име и презиме",
    minCh: 16,
  },
  manager_citizenship: {
    fieldKey: "managerCitizenship",
    secondaryFieldKey: "manager2Citizenship",
    label: "Државјанство на управител",
    placeholder: "Државјанство",
    minCh: 16,
  },
  manager_embg: {
    fieldKey: "managerEmbg",
    secondaryFieldKey: "manager2Embg",
    label: "ЕМБГ на управител",
    placeholder: "13 цифри",
    minCh: 14,
  },
  manager_id_card: {
    fieldKey: "managerIdCard",
    secondaryFieldKey: "manager2IdCard",
    label: "Број на лична карта на управител",
    placeholder: "Бр. лична карта",
    minCh: 10,
  },
  manager_address: {
    fieldKey: "managerAddress",
    secondaryFieldKey: "manager2Address",
    label: "Адреса на живеење на управител",
    placeholder: "Адреса на живеење",
    minCh: 20,
  },
  member1_name: { fieldKey: "fullName", label: "Содружник 1 — име и презиме", placeholder: "Име и презиме", minCh: 16 },
  member1_street: { fieldKey: "street", label: "Содружник 1 — улица", placeholder: "Улица", minCh: 14 },
  member1_street_no: { fieldKey: "houseNumber", label: "Содружник 1 — број", placeholder: "Бр.", minCh: 4 },
  member1_embg: { fieldKey: "embg", label: "Содружник 1 — ЕМБГ", placeholder: "13 цифри", minCh: 14 },
  member2_name: { fieldKey: "coFounderName", label: "Содружник 2 — име и презиме", placeholder: "Име и презиме", minCh: 16 },
  member2_street: { fieldKey: "coFounderStreet", label: "Содружник 2 — улица", placeholder: "Улица", minCh: 14 },
  member2_street_no: { fieldKey: "coFounderHouseNumber", label: "Содружник 2 — број", placeholder: "Бр.", minCh: 4 },
  member2_embg: { fieldKey: "coFounderEmbg", label: "Содружник 2 — ЕМБГ", placeholder: "13 цифри", minCh: 14 },
  capital_amount: { fieldKey: "capitalAmount", label: "Основна главнина", placeholder: "Износ", minCh: 11 },
  member1_contribution: { fieldKey: "member1Contribution", label: "Влог на содружник 1", placeholder: "Износ", minCh: 11 },
  member1_percent: { fieldKey: "member1Percent", label: "Удел на содружник 1 (%)", placeholder: "50", minCh: 4 },
  member2_contribution: { fieldKey: "member2Contribution", label: "Влог на содружник 2", placeholder: "Износ", minCh: 11 },
  member2_percent: { fieldKey: "member2Percent", label: "Удел на содружник 2 (%)", placeholder: "50", minCh: 4 },
  manager1_name: { fieldKey: "managerName", label: "Управител 1 — име и презиме", placeholder: "Име и презиме", minCh: 16 },
  manager1_street: { fieldKey: "managerStreet", label: "Управител 1 — улица", placeholder: "Улица", minCh: 14 },
  manager1_street_no: { fieldKey: "managerHouseNumber", label: "Управител 1 — број", placeholder: "Бр.", minCh: 4 },
  manager1_embg: { fieldKey: "managerEmbg", label: "Управител 1 — ЕМБГ", placeholder: "13 цифри", minCh: 14 },
  manager1_occupation: { fieldKey: "managerOccupation", label: "Управител 1 — занимање", placeholder: "Занимање", minCh: 14 },
  manager2_name: { fieldKey: "manager2Name", label: "Управител 2 — име и презиме", placeholder: "Име и презиме", minCh: 16 },
  manager2_street: { fieldKey: "manager2Street", label: "Управител 2 — улица", placeholder: "Улица", minCh: 14 },
  manager2_street_no: { fieldKey: "manager2HouseNumber", label: "Управител 2 — број", placeholder: "Бр.", minCh: 4 },
  manager2_embg: { fieldKey: "manager2Embg", label: "Управител 2 — ЕМБГ", placeholder: "13 цифри", minCh: 14 },
  manager2_occupation: { fieldKey: "manager2Occupation", label: "Управител 2 — занимање", placeholder: "Занимање", minCh: 14 },
};

const CYR_TO_LAT: Record<string, string> = {
  А: "A", Б: "B", В: "V", Г: "G", Д: "D", Ѓ: "Gj", Е: "E", Ж: "Zh", З: "Z", Ѕ: "Dz",
  И: "I", Ј: "J", К: "K", Л: "L", Љ: "Lj", М: "M", Н: "N", Њ: "Nj", О: "O", П: "P",
  Р: "R", С: "S", Т: "T", Ќ: "Kj", У: "U", Ф: "F", Х: "H", Ц: "C", Ч: "Ch", Џ: "Dzh", Ш: "Sh",
  а: "a", б: "b", в: "v", г: "g", д: "d", ѓ: "gj", е: "e", ж: "zh", з: "z", ѕ: "dz",
  и: "i", ј: "j", к: "k", л: "l", љ: "lj", м: "m", н: "n", њ: "nj", о: "o", п: "p",
  р: "r", с: "s", т: "t", ќе: "kje", ќ: "kj", у: "u", ф: "f", х: "h", ц: "c", ч: "ch", џ: "dzh", ш: "sh",
};

export function transliterateToLatin(input: string): string {
  return Array.from(input)
    .map((ch) => CYR_TO_LAT[ch] ?? ch)
    .join("");
}

/**
 * Resolves effective values and defaults across all shared business documents:
 * - {manager_...} / {manager1_...} defaults to Founder 1 when not independently set
 * - {manager2_...} defaults to Founder 2 when not independently set
 * - {city} (companyCity) defaults to seat city / founder city
 * - {date} defaults to today
 * - ДОО percentages default to 50 and 50; capital is never filled automatically
 */
export function withBusinessDefaults(
  raw: Partial<CitizenProfileData>,
  options: {
    includeBuiltInDefaults?: boolean;
    dateStr?: string;
    overriddenKeys?: ReadonlySet<keyof CitizenProfileData>;
  } = {},
): Partial<CitizenProfileData> {
  const next: Partial<CitizenProfileData> = { ...raw };
  const ov = options.overriddenKeys;
  const canDefault = (key: keyof CitizenProfileData) => !ov?.has(key) && !next[key]?.trim();

  if (options.includeBuiltInDefaults) {
    if (canDefault("docDate") && options.dateStr) next.docDate = options.dateStr;
    if (canDefault("member1Percent")) next.member1Percent = "50";
    if (canDefault("member2Percent")) next.member2Percent = "50";
  }

  // Founder 1 name / address sync
  if (canDefault("fullName") && (next.firstName?.trim() || next.lastName?.trim())) {
    next.fullName = `${next.firstName ?? ""} ${next.lastName ?? ""}`.trim();
  }
  if (canDefault("address") && next.street?.trim()) {
    next.address = next.houseNumber?.trim()
      ? `${next.street.trim()} бр. ${next.houseNumber.trim()}`
      : next.street.trim();
  }

  // Firm & seat sync
  if (canDefault("shortName") && next.companyName?.trim()) {
    next.shortName = next.companyName;
  }
  if (canDefault("companyNameLatin") && next.companyName?.trim()) {
    next.companyNameLatin = transliterateToLatin(next.companyName.trim());
  }
  if (canDefault("companyAddress") && next.companyStreet?.trim()) {
    next.companyAddress = next.companyHouseNumber?.trim()
      ? `${next.companyStreet.trim()} бр. ${next.companyHouseNumber.trim()}`
      : next.companyStreet.trim();
  }
  if (canDefault("companyCity") && next.city?.trim()) {
    next.companyCity = next.city;
  }

  // Founder 2 address sync
  if (canDefault("coFounderName") && next.coFounders?.trim()) {
    next.coFounderName = next.coFounders.split("(")[0]!.trim();
  }
  if (canDefault("coFounderAddress") && next.coFounderStreet?.trim()) {
    next.coFounderAddress = next.coFounderHouseNumber?.trim()
      ? `${next.coFounderStreet.trim()} бр. ${next.coFounderHouseNumber.trim()}`
      : next.coFounderStreet.trim();
  }

  // Manager 1 defaults to Founder 1
  if (canDefault("managerName") && next.fullName?.trim()) next.managerName = next.fullName;
  if (canDefault("managerCitizenship") && next.citizenship?.trim()) next.managerCitizenship = next.citizenship;
  if (canDefault("managerEmbg") && next.embg?.trim()) next.managerEmbg = next.embg;
  if (canDefault("managerIdCard") && next.idCardNumber?.trim()) next.managerIdCard = next.idCardNumber;
  if (canDefault("managerStreet") && next.street?.trim()) next.managerStreet = next.street;
  if (canDefault("managerHouseNumber") && next.houseNumber?.trim()) next.managerHouseNumber = next.houseNumber;
  if (canDefault("managerAddress") && next.address?.trim()) next.managerAddress = next.address;
  if (canDefault("managerOccupation") && next.occupation?.trim()) next.managerOccupation = next.occupation;

  // Manager 2 defaults to Founder 2
  if (canDefault("manager2Name") && next.coFounderName?.trim()) next.manager2Name = next.coFounderName;
  if (canDefault("manager2Citizenship") && next.coFounderCitizenship?.trim()) next.manager2Citizenship = next.coFounderCitizenship;
  if (canDefault("manager2Embg") && next.coFounderEmbg?.trim()) next.manager2Embg = next.coFounderEmbg;
  if (canDefault("manager2IdCard") && next.coFounderIdCard?.trim()) next.manager2IdCard = next.coFounderIdCard;
  if (canDefault("manager2Street") && next.coFounderStreet?.trim()) next.manager2Street = next.coFounderStreet;
  if (canDefault("manager2HouseNumber") && next.coFounderHouseNumber?.trim()) next.manager2HouseNumber = next.coFounderHouseNumber;
  if (canDefault("manager2Address") && next.coFounderAddress?.trim()) next.manager2Address = next.coFounderAddress;
  if (canDefault("manager2Occupation") && next.coFounderOccupation?.trim()) next.manager2Occupation = next.coFounderOccupation;

  return next;
}
