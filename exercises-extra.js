/* LinguaDesk – ćwiczenia: Testy ABCD i Tłumaczenia (exercises-extra.js)
   Ładuj PO script.js. Działa na kartach [data-exercise="quiz"] i [data-exercise="translation"]. */
(() => {
  const page = document.getElementById("exercises");
  if (!page) return;

  /* ---------- NARZĘDZIA ---------- */
  const LOG_KEY = "linguadesk-review-log", HIST_KEY = "ld_exercise_history", TOOLS_KEY = "ld_set_tools";
  const read = (k, f) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? f : v; } catch { return f; } };
  const write = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[c]));
  const pad = (n) => String(n).padStart(2, "0");
  const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const shuffle = (a) => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
  const ws = () => document.getElementById("ld-exercise-workspace");
  const getSets = () => (typeof ldStudySets !== "undefined" && Array.isArray(ldStudySets)) ? ldStudySets : read("linguadesk-study-sets-v2", []);
  const saveSets = () => { if (typeof ldSetsSave === "function") ldSetsSave(); else write("linguadesk-study-sets-v2", getSets()); };

  const LANGS = [
    { id: "es", name: "Hiszpański", flag: "🇪🇸", keys: ["á", "é", "í", "ó", "ú", "ñ", "ü", "¿", "¡"] },
    { id: "en", name: "Angielski", flag: "🇬🇧", keys: [] },
    { id: "it", name: "Włoski", flag: "🇮🇹", keys: ["à", "è", "é", "ì", "ò", "ù"] },
    { id: "de", name: "Niemiecki", flag: "🇩🇪", keys: ["ä", "ö", "ü", "ß"] },
    { id: "fr", name: "Francuski", flag: "🇫🇷", keys: ["à", "â", "ç", "é", "è", "ê", "ë", "î", "ï", "ô", "ù", "û", "œ"] }
  ];
  const LEVELS = [
    ["A1", "Początkujący"], ["A2", "Podstawowy"], ["B1", "Średnio zaawansowany"],
    ["B2", "Wyższy średnio zaawansowany"], ["C1", "Zaawansowany"], ["C2", "Biegły"]
  ];
  const MODE = {
    quiz: { label: "TESTY ABCD", icon: "✓", setupTitle: "Przygotuj się do testu", minCards: 2 },
    translation: { label: "TŁUMACZENIA", icon: "⇄", setupTitle: "Przygotuj się do tłumaczeń", minCards: 1 }
  };

  /* ---------- BANK PYTAŃ (hiszpański) ---------- */
  // [pytanie, poprawna, [błędne x3], wyjaśnienie]
  const QUIZ = { es: {
    A1: [
      ["Jak po hiszpańsku „dzień dobry” (rano)?", "Buenos días", ["Buenas noches", "Hasta luego", "Gracias"], "Buenos días mówimy od rana do południa."],
      ["Co znaczy „la casa”?", "dom", ["kot", "stół", "okno"]],
      ["Wybierz poprawną formę: Yo ___ estudiante.", "soy", ["eres", "es", "son"], "Czasownik ser: yo soy."],
      ["Wybierz rodzajnik: ___ libro", "el", ["la", "los", "las"], "Libro jest rodzaju męskiego."],
      ["Jak po hiszpańsku „dziękuję”?", "gracias", ["por favor", "perdón", "adiós"]],
      ["Co znaczy „el agua”?", "woda", ["ogień", "mleko", "chleb"]],
      ["Wybierz poprawną formę: Ella ___ en Madrid. (vivir)", "vive", ["vivo", "vives", "viven"]],
      ["Jak po hiszpańsku „trzy”?", "tres", ["dos", "cuatro", "seis"]],
      ["Co znaczy „¿Cómo te llamas?”", "Jak masz na imię?", ["Ile masz lat?", "Skąd jesteś?", "Gdzie mieszkasz?"]],
      ["Liczba mnoga od „el gato”", "los gatos", ["las gatas", "el gatos", "los gato"]],
      ["Wybierz poprawną formę: Nosotros ___ amigos. (ser)", "somos", ["sois", "son", "soy"]],
      ["Co znaczy „rojo”?", "czerwony", ["niebieski", "zielony", "żółty"]]
    ],
    A2: [
      ["Pretérito perfecto: Yo ___ comido paella.", "he", ["has", "ha", "hemos"], "Haber + imiesłów: he comido."],
      ["Wybierz poprawną formę: Mis padres ___ en casa.", "están", ["son", "está", "estamos"]],
      ["Co znaczy „la cuenta” w restauracji?", "rachunek", ["menu", "napiwek", "stolik"]],
      ["Wybierz zaimek: A mí ___ gusta el café.", "me", ["te", "le", "se"]],
      ["Rozkaźnik (tú) od „hablar”", "habla", ["hablas", "hable", "hablar"]],
      ["Wybierz poprawną formę: Ayer yo ___ al cine. (ir)", "fui", ["voy", "iba", "iré"]],
      ["Co znaczy „más grande que”?", "większy niż", ["tak duży jak", "największy", "mniejszy niż"]],
      ["Wybierz zaimek: Veo a María. → ___ veo.", "La", ["Lo", "Le", "Las"]],
      ["Co znaczy „el aeropuerto”?", "lotnisko", ["dworzec", "port", "przystanek"]],
      ["Wybierz poprawną formę: Mañana ___ a visitar a mi abuela.", "voy", ["vas", "va", "vamos"], "Ir a + bezokolicznik: voy a visitar."],
      ["Wybierz zaimek zwrotny: Yo ___ levanto a las siete.", "me", ["te", "se", "nos"]],
      ["Co znaczy „doler” w zdaniu „Me duele la cabeza”?", "boleć", ["kręcić", "swędzieć", "spać"]]
    ],
    B1: [
      ["Pretérito indefinido od „tener” (yo)", "tuve", ["tenía", "tuvo", "tendré"]],
      ["Wybierz poprawną formę: Cuando era niño, ___ en el campo. (vivir)", "vivía", ["viví", "vivo", "viviré"], "Opisujemy zwyczaje z przeszłości – pretérito imperfecto."],
      ["Futuro simple od „hacer” (yo)", "haré", ["haría", "hago", "hice"]],
      ["Wybierz poprawną formę: Yo ___ viajar a Japón. (querer, condicional)", "querría", ["quería", "querré", "quiera"]],
      ["Wybierz poprawną formę: Espero que tú ___ bien. (estar)", "estés", ["estás", "estar", "estarás"], "Esperar que + subjuntivo."],
      ["Co znaczy „aunque”?", "chociaż, nawet jeśli", ["ponieważ", "dlatego", "podczas gdy"]],
      ["Wybierz poprawną formę: Si tengo tiempo, ___ al gimnasio.", "voy", ["fuera", "iría", "hubiera ido"], "Si + presente → presente."],
      ["Wybierz poprawną formę: Cuando llegué, ellos ya ___ salido.", "habían", ["han", "hayan", "habrán"], "Pluscuamperfecto: habían salido."],
      ["Wybierz przyimek: Pienso ___ mi futuro.", "en", ["de", "a", "por"]],
      ["Co znaczy „sin embargo”?", "jednak", ["dlatego", "ponadto", "podczas"]],
      ["Strona bierna: La casa ___ construida en 1990.", "fue", ["es", "será", "había"]],
      ["Zaimek względny: El chico ___ vive aquí es mi primo.", "que", ["donde", "cuyo", "cuando"]]
    ],
    B2: [
      ["Wybierz poprawną formę: Si ___ más dinero, compraría una casa.", "tuviera", ["tengo", "tendría", "tuve"], "Si + subjuntivo imperfecto → condicional."],
      ["Wybierz: Me alegro de que hayas ___ a verme.", "venido", ["vino", "viniendo", "vengas"]],
      ["Wybierz poprawną formę: Yo ___ ido si me hubieras avisado.", "habría", ["había", "haya", "habré"], "Condicional złożony: habría ido."],
      ["Wybierz poprawną formę: No creo que ___ razón. (tener)", "tenga", ["tiene", "tendrá", "tenía"]],
      ["Idiom „estar en las nubes” znaczy", "być rozkojarzonym", ["być bardzo szczęśliwym", "mieć dużo pieniędzy", "być chorym"]],
      ["Zgodność czasów: Dijo que ___ al día siguiente. (venir)", "vendría", ["vendrá", "viene", "vino"]],
      ["Mowa zależna: „Estoy cansado”, dijo. → Dijo que ___ cansado.", "estaba", ["está", "estuvo", "estará"]],
      ["Co znaczy „a pesar de que”?", "mimo że", ["dlatego że", "żeby", "zanim"]],
      ["Wybierz poprawną formę: Es importante que ___ puntual. (ser, tú)", "seas", ["eres", "serás", "fuiste"]],
      ["W zdaniu „Se lo di a ella” zaimek „lo” oznacza", "dopełnienie bliższe (rzecz)", ["dopełnienie dalsze (osobę)", "podmiot", "zaimek zwrotny"], "Lo to rzecz, którą dałem; „a ella” to osoba (le → se)."],
      ["Perífrasis „acabar de + bezokolicznik” znaczy", "właśnie coś zrobić", ["zamierzać", "musieć", "kończyć się"]],
      ["Wybierz poprawną formę: Ojalá ___ mañana. (llover)", "llueva", ["llueve", "lloverá", "llovió"], "Ojalá + subjuntivo."]
    ],
    C1: [
      ["Wybierz poprawną formę: Cuanto más ___, más aprendes. (estudiar, tú)", "estudias", ["estudies", "estudiaras", "estudiarás"]],
      ["Co znaczy „darse cuenta de”?", "zdawać sobie sprawę", ["rozliczyć się", "wydać pieniądze", "zaprosić"]],
      ["Wybierz poprawną formę: Apenas ___ llegado, empezó a llover.", "había", ["habrá", "ha", "haya"]],
      ["Wybierz poprawną formę: No es que ___ difícil, sino que no tengo tiempo.", "sea", ["es", "fue", "será"], "No es que + subjuntivo."],
      ["Idiom „tomar el pelo a alguien” znaczy", "nabierać kogoś", ["obciąć komuś włosy", "ukarać kogoś", "zaprosić kogoś"]],
      ["Wybierz zaimek (formalnie): ___ agradecería su respuesta.", "Le", ["Te", "Lo", "Se"]],
      ["Wybierz poprawną formę: De haberlo sabido, ___ venido.", "habría", ["había", "he", "hay"]],
      ["Co znaczy „ni siquiera”?", "nawet nie", ["ani też", "jeszcze nie", "wcale tak"]],
      ["Wybierz poprawną formę: Se busca una persona que ___ tres idiomas.", "hable", ["habla", "hablará", "hablaba"], "Nieznany (nieokreślony) odbiorca → subjuntivo."],
      ["Nominalizacja: „llegar” → „la ___”", "llegada", ["llegado", "llegando", "llegar"]],
      ["Wybierz poprawną formę: Por mucho que ___, no lo conseguirás. (intentar, tú)", "intentes", ["intentas", "intentaste", "intentarás"]],
      ["Co znaczy „a la larga”?", "na dłuższą metę", ["na szybko", "z daleka", "z wyprzedzeniem"]]
    ],
    C2: [
      ["Co znaczy „dar largas a algo”?", "przeciągać, zwlekać", ["skracać", "dawać prezent", "oddawać"]],
      ["Wybierz poprawną formę: Quienquiera que ___ la verdad, que hable. (saber)", "sepa", ["sabe", "sabrá", "supo"]],
      ["Gdzie najczęściej używa się formy „vos tenés” (voseo)?", "w Argentynie i Urugwaju", ["w Hiszpanii", "w Meksyku", "na Kubie"]],
      ["Wybierz poprawną formę: Hubiera ___ mejor no decirlo. (ser)", "sido", ["sea", "fuera", "siendo"]],
      ["Co znaczy dawna forma „vuestra merced”?", "dawna forma grzecznościowa (przodek „usted”)", ["dawne pożegnanie", "tytuł królewski", "nazwa waluty"]],
      ["Wybierz poprawną formę: Más vale que ___ ahora. (irse, nosotros)", "nos vayamos", ["nos vamos", "nos iremos", "nos fuimos"]],
      ["Co znaczy „no obstante”?", "mimo to", ["ponadto", "dlatego", "podczas"]],
      ["Mówisz „¡Qué listo eres!” po czyimś błędzie. W domyśle chodzi o to, że", "ktoś zachował się głupio (ironia)", ["to pochwała", "to pytanie", "to prośba"]],
      ["Co znaczy „a regañadientes”?", "niechętnie", ["chętnie", "głośno", "po cichu"]],
      ["Co znaczy „hacer de tripas corazón”?", "zebrać się na odwagę mimo niechęci", ["dobrze się najeść", "kogoś pocieszyć", "zrobić komuś na złość"]],
      ["Wybierz poprawną formę: Ni que ___ tonto. (ser, yo)", "fuera", ["sea", "soy", "fui"], "„Ni que fuera tonto” = „Jakbym był głupi!”."],
      ["Co znaczy „el qué dirán”?", "opinia innych ludzi", ["pytanie retoryczne", "przysłowie", "wykrzyknik"]]
    ]
  }};
  // [polskie zdanie, [akceptowane tłumaczenia]]
  const TRANS = { es: {
    A1: [
      ["Jestem studentem.", ["Soy estudiante."]],
      ["Mam dwadzieścia lat.", ["Tengo veinte años."]],
      ["Jak masz na imię?", ["¿Cómo te llamas?"]],
      ["Mieszkam w Madrycie.", ["Vivo en Madrid."]],
      ["Lubię kawę.", ["Me gusta el café."]],
      ["Dzień dobry, jak się masz?", ["Buenos días, ¿cómo estás?"]],
      ["Gdzie jest łazienka?", ["¿Dónde está el baño?"]],
      ["To jest moja siostra.", ["Esta es mi hermana.", "Ella es mi hermana."]],
      ["Bardzo dziękuję.", ["Muchas gracias.", "Muchísimas gracias."]],
      ["Mam dwa koty.", ["Tengo dos gatos."]]
    ],
    A2: [
      ["Wczoraj poszedłem do kina.", ["Ayer fui al cine."]],
      ["Jutro będę się uczyć hiszpańskiego.", ["Mañana voy a estudiar español.", "Mañana estudiaré español."]],
      ["Wstaję codziennie o siódmej.", ["Me levanto todos los días a las siete."]],
      ["Czy możesz mi pomóc?", ["¿Puedes ayudarme?", "¿Me puedes ayudar?"]],
      ["Ten dom jest większy niż mój.", ["Esta casa es más grande que la mía."]],
      ["W zeszłym roku byłem w Barcelonie.", ["El año pasado estuve en Barcelona.", "Estuve en Barcelona el año pasado."]],
      ["Boli mnie głowa.", ["Me duele la cabeza."]],
      ["Chciałbym kawę z mlekiem.", ["Quisiera un café con leche.", "Me gustaría un café con leche."]],
      ["Widzę ją codziennie.", ["La veo todos los días."]],
      ["Jak dojść na dworzec?", ["¿Cómo llego a la estación?", "¿Cómo se llega a la estación?"]]
    ],
    B1: [
      ["Kiedy byłem dzieckiem, mieszkałem na wsi.", ["Cuando era niño, vivía en el campo.", "Cuando era pequeño, vivía en el campo."]],
      ["Jeśli będę miał czas, pójdę na siłownię.", ["Si tengo tiempo, iré al gimnasio.", "Si tengo tiempo, voy al gimnasio."]],
      ["Chciałbym, żebyś przyszedł na moje urodziny.", ["Me gustaría que vinieras a mi cumpleaños."]],
      ["Myślę, że to dobry pomysł.", ["Creo que es una buena idea.", "Pienso que es una buena idea."]],
      ["Kiedy dotarłem, oni już wyszli.", ["Cuando llegué, ya habían salido.", "Cuando llegué, ellos ya habían salido."]],
      ["Ta książka została napisana w 1990 roku.", ["Este libro fue escrito en 1990.", "Este libro fue escrito en el año 1990."]],
      ["Nie wiem, gdzie on mieszka.", ["No sé dónde vive.", "No sé dónde vive él."]],
      ["Mimo że jestem zmęczony, pracuję.", ["Aunque estoy cansado, trabajo.", "Aunque esté cansado, trabajo."]],
      ["Zapomniałem zadzwonić do mamy.", ["Me olvidé de llamar a mi madre.", "Olvidé llamar a mi madre.", "Se me olvidó llamar a mi madre."]],
      ["Lubię podróżować, ponieważ poznaję nowych ludzi.", ["Me gusta viajar porque conozco gente nueva.", "Me gusta viajar porque conozco a gente nueva."]]
    ],
    B2: [
      ["Gdybym miał więcej pieniędzy, kupiłbym dom.", ["Si tuviera más dinero, compraría una casa.", "Si tuviese más dinero, compraría una casa."]],
      ["Powiedział, że przyjedzie następnego dnia.", ["Dijo que vendría al día siguiente."]],
      ["Cieszę się, że do mnie przyszedłeś.", ["Me alegro de que hayas venido a verme.", "Me alegro de que hayas venido."]],
      ["Gdybyś mnie uprzedził, poszedłbym.", ["Si me hubieras avisado, habría ido.", "Si me hubieras avisado, hubiera ido.", "Si me hubieses avisado, habría ido."]],
      ["Nie sądzę, żeby on miał rację.", ["No creo que tenga razón.", "No creo que él tenga razón."]],
      ["Ważne jest, żebyś był punktualny.", ["Es importante que seas puntual."]],
      ["Właśnie skończyłem pracę.", ["Acabo de terminar el trabajo.", "Acabo de terminar mi trabajo."]],
      ["Chociaż padało, wyszliśmy na spacer.", ["Aunque llovía, salimos a pasear.", "A pesar de que llovía, salimos a pasear.", "Aunque llovía, salimos a caminar."]],
      ["Daj mi to. (jednym słowem)", ["Dámelo."]],
      ["Powiedział mi, że jest zmęczony.", ["Me dijo que estaba cansado."]]
    ],
    C1: [
      ["Im więcej się uczysz, tym więcej wiesz.", ["Cuanto más estudias, más sabes.", "Cuanto más aprendes, más sabes."]],
      ["Ledwo wszedł, zaczęło padać.", ["Apenas había entrado, empezó a llover.", "Apenas entró, empezó a llover."]],
      ["Gdybym wiedział, byłbym przyszedł.", ["De haberlo sabido, habría venido.", "Si lo hubiera sabido, habría venido.", "Si lo hubiese sabido, habría venido."]],
      ["Szukamy osoby, która mówi trzema językami.", ["Buscamos una persona que hable tres idiomas."]],
      ["Byłbym wdzięczny za Pana odpowiedź. (formalnie)", ["Le agradecería su respuesta.", "Le agradecería la respuesta.", "Le agradecería una respuesta."]],
      ["Nie chodzi o to, że to trudne, tylko że nie mam czasu.", ["No es que sea difícil, sino que no tengo tiempo."]],
      ["Na dłuższą metę to się opłaci.", ["A la larga merecerá la pena.", "A la larga valdrá la pena.", "A la larga compensará.", "A la larga eso compensa.", "A la larga merece la pena."]],
      ["Choćbyś się bardzo starał, nie uda ci się.", ["Por mucho que lo intentes, no lo conseguirás.", "Por mucho que te esfuerces, no lo conseguirás."]],
      ["Zdał sobie sprawę, że się pomylił.", ["Se dio cuenta de que se había equivocado.", "Se dio cuenta de que se equivocó.", "Se dio cuenta de que estaba equivocado."]],
      ["Nawet nie zadzwonił.", ["Ni siquiera llamó.", "Ni siquiera telefoneó.", "Ni siquiera ha llamado."]]
    ],
    C2: [
      ["Lepiej, żebyśmy już poszli.", ["Más vale que nos vayamos ya.", "Más vale que nos vayamos ahora."]],
      ["Jakbym był głupi! (potocznie, z oburzeniem)", ["Ni que fuera tonto.", "¡Ni que fuera tonto!", "Como si fuera tonto."]],
      ["Zrobił to niechętnie.", ["Lo hizo a regañadientes."]],
      ["Ktokolwiek zna prawdę, niech mówi.", ["Quienquiera que sepa la verdad, que hable.", "Quien sepa la verdad, que hable.", "Que hable quien sepa la verdad."]],
      ["Lepiej byłoby tego nie mówić. (o przeszłości)", ["Hubiera sido mejor no decirlo.", "Habría sido mejor no decirlo.", "Hubiese sido mejor no decirlo."]],
      ["Mimo wszystko postanowił zostać.", ["No obstante, decidió quedarse.", "A pesar de todo, decidió quedarse.", "Pese a todo, decidió quedarse.", "Aun así, decidió quedarse.", "Con todo, decidió quedarse."]],
      ["Przeciągał sprawę w nieskończoność.", ["Le dio largas al asunto.", "Dio largas al asunto."]],
      ["Zebrał się w sobie i zaśpiewał.", ["Hizo de tripas corazón y cantó.", "Hizo de tripas corazón y se puso a cantar."]],
      ["Przejmuje się tym, co powiedzą ludzie.", ["Le preocupa el qué dirán.", "Se preocupa por el qué dirán.", "Le importa el qué dirán."]],
      ["Ktokolwiek to zrobił, zapłaci za to.", ["Quienquiera que lo haya hecho, lo pagará.", "Quien lo haya hecho lo pagará.", "Quienquiera que lo haya hecho pagará por ello.", "Quien lo haya hecho pagará por ello."]]
    ]
  }};

  /* ---------- BANKI: angielski, włoski, niemiecki, francuski ---------- */
  const EXTRA = {"Q":{"en":{"A1":[["Jak po angielsku „dzień dobry” (rano)?","Good morning",["Good night","Goodbye","Thank you"],""],["Co znaczy „a house”?","dom",["kot","stół","okno"],""],["Wybierz: I ___ a student.","am",["is","are","be"],"I am – forma czasownika be dla „I”."],["Wybierz: She ___ from Poland.","is",["am","are","be"],""],["Liczba mnoga od „a child”","children",["childs","childrens","childes"],""],["Co znaczy „water”?","woda",["ogień","mleko","chleb"],""],["Wybierz: They ___ two cats.","have",["has","is","are"],""],["Jak po angielsku „trzy”?","three",["two","four","tree"],""],["Co znaczy „What's your name?”","Jak masz na imię?",["Ile masz lat?","Skąd jesteś?","Gdzie mieszkasz?"],""],["Wybierz: There ___ a book on the table.","is",["are","am","be"],""]],"A2":[["Wybierz: Yesterday I ___ to the cinema. (go)","went",["go","goes","gone"],""],["Wybierz: She is ___ than her sister.","taller",["tall","tallest","more tall"],""],["Wybierz: I ___ watching TV when you called.","was",["were","am","been"],""],["Co znaczy „the bill” w restauracji?","rachunek",["menu","napiwek","stolik"],""],["Wybierz: We ___ visit Rome next year. (plan)","are going to",["going to","is going to","will going to"],""],["Wybierz: There isn't ___ milk.","any",["some","a","many"],""],["Wybierz: How ___ apples do you want?","many",["much","long","often"],""],["Wybierz: He ___ a letter now. (write)","is writing",["writes","wrote","write"],""],["Co znaczy „borrow”?","pożyczyć (od kogoś)",["pożyczyć (komuś)","kupić","oddać"],""],["Wybierz: The film was ___ boring that we left.","so",["such","very","too"],""]],"B1":[["Wybierz: I have lived here ___ 2015.","since",["for","from","during"],""],["Wybierz: If it rains, we ___ at home.","will stay",["would stay","stay","stayed"],"Pierwszy okres warunkowy: if + present, will + bezokolicznik."],["Wybierz: She asked me where I ___.","lived",["live","am living","have lived"],""],["Wybierz: This book ___ by a famous author.","was written",["wrote","has wrote","is write"],""],["Co znaczy „although”?","chociaż",["ponieważ","dlatego","podczas"],""],["Wybierz: You ___ wear a seat belt. (obowiązek)","must",["might","can","would"],""],["Wybierz: I'm used to ___ early.","getting up",["get up","got up","to get up"],""],["Wybierz: He ___ for two hours when I arrived.","had been waiting",["was wait","has waited","waits"],""],["Wybierz: The man ___ lives next door is a doctor.","who",["which","whose","whom"],""],["Co znaczy „however”?","jednak",["dlatego","ponadto","podczas"],""]],"B2":[["Wybierz: If I ___ rich, I would travel the world.","were",["am","will be","would be"],"W drugim okresie warunkowym używamy were / was."],["Wybierz: I wish I ___ more time.","had",["have","would have","has"],""],["Wybierz: If she had studied, she ___ the exam.","would have passed",["would pass","had passed","will pass"],""],["Wybierz: He suggested ___ a taxi.","taking",["to take","take","took"],""],["Idiom „break the ice” znaczy","przełamać lody",["stłuc lód","zrobić zimny napój","zaczekać"],""],["Wybierz: By next June, they ___ married for ten years.","will have been",["will be been","are","have"],""],["Wybierz: She denied ___ the money.","taking",["to take","take","took"],""],["Wybierz: Not only ___ late, but he also forgot the documents.","was he",["he was","did he","he is"],""],["Co znaczy „despite”?","mimo",["z powodu","zamiast","oprócz"],""],["Wybierz: The report ___ to be finished by Friday.","is supposed",["supposes","is suppose","supposed"],""]],"C1":[["Wybierz: Had I known, I ___ differently.","would have acted",["would act","had acted","will act"],""],["Co znaczy „reluctant”?","niechętny",["chętny","zmęczony","zły"],""],["Wybierz: Hardly ___ arrived when it started to rain.","had he",["he had","did he","has he"],""],["Idiom „bite the bullet” znaczy","zacisnąć zęby i zrobić trudną rzecz",["zrezygnować","wystrzelić","zachować spokój"],""],["Wybierz: It's high time you ___ a decision.","made",["make","will make","have made"],""],["Wybierz: She is said ___ five languages.","to speak",["speaking","to speaking","speaks"],""],["Co znaczy „to undermine”?","podkopywać, osłabiać",["wzmacniać","podkreślać","zakończyć"],""],["Wybierz: No sooner had we left ___ the storm began.","than",["when","then","that"],""],["Wybierz: I'd rather you ___ smoke here.","didn't",["don't","won't","not"],""],["Wybierz: ___ the weather, we'll go hiking. (niezależnie od)","Regardless of",["Instead of","Owing to","Because of"],""]],"C2":[["Co znaczy idiom „a blessing in disguise”?","szczęście w nieszczęściu",["ukryty wróg","maskarada","fałszywa obietnica"],""],["Wybierz: Were it not for your help, I ___ failed.","would have",["will have","had","would"],""],["Co znaczy „ubiquitous”?","wszechobecny",["rzadki","starożytny","niebezpieczny"],""],["Wybierz: Little ___ she know about the surprise.","did",["does","had","was"],""],["Co znaczy „to mitigate”?","łagodzić",["pogarszać","ignorować","powtarzać"],""],["Wybierz: He behaved as though he ___ the owner.","were",["is","will be","has been"],""],["Idiom „the elephant in the room” znaczy","oczywisty problem, o którym nikt nie mówi",["duży wydatek","słoń w zoo","zły żart"],""],["Wybierz: Seldom ___ such dedication.","have I seen",["I have seen","did I saw","I saw"],""],["Co znaczy „lest” w zdaniu „Lest we forget”?","żeby nie",["ponieważ","chociaż","jeśli"],""],["Wybierz: It is imperative that he ___ on time.","be",["is","will be","was"],""]]},"it":{"A1":[["Jak po włosku „dzień dobry”?","Buongiorno",["Buonanotte","Arrivederci","Grazie"],""],["Co znaczy „la casa”?","dom",["kot","stół","okno"],""],["Wybierz: Io ___ studente.","sono",["sei","è","siamo"],""],["Wybierz rodzajnik: ___ libro","il",["la","le","gli"],""],["Jak po włosku „dziękuję”?","grazie",["prego","scusa","ciao"],""],["Co znaczy „l'acqua”?","woda",["ogień","mleko","chleb"],""],["Wybierz: Lei ___ a Roma. (abitare)","abita",["abito","abiti","abitano"],""],["Jak po włosku „trzy”?","tre",["due","quattro","sei"],""],["Co znaczy „Come ti chiami?”","Jak masz na imię?",["Ile masz lat?","Skąd jesteś?","Gdzie mieszkasz?"],""],["Wybierz: Noi ___ amici. (essere)","siamo",["siete","sono","sei"],""]],"A2":[["Wybierz: Ieri io ___ al cinema. (andare)","sono andato",["ho andato","andavo","andrò"],"Andare tworzy czas przeszły z essere: sono andato/a."],["Wybierz: Ho ___ la pizza. (mangiare)","mangiato",["mangiare","mangiando","mangio"],""],["Co znaczy „il conto” w restauracji?","rachunek",["menu","napiwek","stolik"],""],["Wybierz: Mi ___ il caffè.","piace",["piacciono","piaci","piaccio"],""],["Wybierz: Io ___ alle sette. (svegliarsi)","mi sveglio",["ti svegli","si sveglia","sveglio"],""],["Wybierz: Mario è ___ di Luca.","più alto",["alto più","tanto alto","molto alto"],""],["Wybierz zaimek: Vedo Maria. → ___ vedo.","La",["Lo","Le","Li"],""],["Co znaczy „la stazione”?","dworzec",["lotnisko","port","przystanek"],""],["Wybierz: Domani ___ a trovare mia nonna. (andare)","vado",["vai","va","andiamo"],""],["Wybierz: Quando ero piccolo, ___ in campagna. (abitare)","abitavo",["abitai","abito","abiterò"],""]],"B1":[["Wybierz: Se ho tempo, ___ in palestra.","vado",["andrei","andassi","sarei andato"],""],["Futuro semplice od „fare” (io)","farò",["farei","faccio","feci"],""],["Wybierz: Io ___ viaggiare in Giappone. (volere, condizionale)","vorrei",["volevo","vorrò","voglia"],""],["Wybierz: Spero che tu ___ bene. (stare)","stia",["stai","stare","starai"],"Sperare che + congiuntivo."],["Co znaczy „anche se”?","chociaż, nawet jeśli",["ponieważ","dlatego","podczas gdy"],""],["Wybierz: Quando sono arrivato, loro ___ già usciti.","erano",["sono","siano","saranno"],""],["Wybierz: Penso ___ mio futuro.","al",["del","nel","sul"],""],["Co znaczy „tuttavia”?","jednak",["dlatego","ponadto","podczas"],""],["Wybierz: Il libro ___ scritto nel 1990.","è stato",["ha","era","sarà"],""],["Zaimek względny: L'uomo ___ abita qui è mio cugino.","che",["cui","dove","quando"],""]],"B2":[["Wybierz: Se ___ più soldi, comprerei una casa. (avere)","avessi",["ho","avrei","ebbi"],"Se + congiuntivo imperfetto → condizionale."],["Wybierz: Sono contento che tu sia ___ a trovarmi.","venuto",["venire","venendo","vieni"],""],["Wybierz: Se me l'avessi detto, ___ andato.","sarei",["ero","sia","sarò"],""],["Wybierz: Non credo che lui ___ ragione. (avere)","abbia",["ha","avrà","aveva"],""],["Idiom „in bocca al lupo” oznacza życzenie","powodzenia",["uważaj","dobrego apetytu","szybkiego powrotu"],""],["Wybierz: Ha detto che ___ il giorno dopo. (venire)","sarebbe venuto",["verrà","viene","è venuto"],""],["Co znaczy „nonostante”?","mimo",["z powodu","zamiast","oprócz"],""],["Wybierz: È importante che tu ___ puntuale. (essere)","sia",["sei","sarai","fosti"],""],["W zdaniu „Gliel'ho dato” „lo” oznacza","dopełnienie bliższe (rzecz)",["dopełnienie dalsze (osobę)","podmiot","zaimek zwrotny"],""],["Konstrukcja „stare per + bezokolicznik” znaczy","mieć zaraz coś zrobić",["przestać","musieć","lubić"],""]],"C1":[["Wybierz: Benché ___ stanco, ha continuato. (essere)","fosse",["era","è","sia"],""],["Co znaczy „accorgersi di”?","zauważyć, zdać sobie sprawę",["rozliczyć się","wydać pieniądze","zaprosić"],""],["Wybierz: Avessi saputo, ___ venuto.","sarei",["ero","ho","avrei"],""],["Wybierz: Cerco una persona che ___ tre lingue. (parlare)","parli",["parla","parlerà","parlava"],""],["Idiom „prendere in giro” znaczy","nabierać kogoś",["obciąć komuś włosy","ukarać","zaprosić"],""],["Wybierz (formalnie): ___ ringrazio per la risposta.","La",["Ti","Lo","Si"],""],["Co znaczy „neanche”?","nawet nie",["także","jeszcze nie","wcale"],""],["Wybierz: Per quanto tu ___, non ce la farai. (provare)","provi",["provavi","proverai","hai provato"],""],["Nominalizacja: „arrivare” → „l'___”","arrivo",["arrivato","arrivando","arrivare"],""],["Co znaczy „alla lunga”?","na dłuższą metę",["na szybko","z daleka","z wyprzedzeniem"],""]],"C2":[["Co znaczy „menare il can per l'aia”?","owijać w bawełnę, zwlekać",["wyprowadzać psa","kłamać","zgadzać się"],""],["Wybierz: Chiunque ___ la verità, parli. (sapere)","sappia",["sa","saprà","seppe"],""],["Wybierz: Sarebbe stato meglio non averlo ___. (dire)","detto",["dire","dicendo","dice"],""],["Co znaczy „nondimeno”?","mimo to",["ponadto","dlatego","podczas"],""],["Co znaczy „a malincuore”?","niechętnie",["chętnie","głośno","po cichu"],""],["Co znaczy „fare di necessità virtù”?","zrobić cnotę z konieczności",["dobrze się najeść","kogoś pocieszyć","zrobić na złość"],""],["Wybierz: Come se ___ stupido! (essere, io)","fossi",["sono","sia","ero"],""],["Co znaczy „dato che”?","ponieważ, skoro",["chociaż","dopóki","zanim"],""],["Wybierz: Magari ___ vero! (essere)","fosse",["è","sia","sarà"],""],["Co znaczy „in fin dei conti”?","koniec końców",["na początku","w międzyczasie","na szczęście"],""]]},"de":{"A1":[["Jak po niemiecku „dzień dobry”?","Guten Tag",["Gute Nacht","Auf Wiedersehen","Danke"],""],["Co znaczy „das Haus”?","dom",["kot","stół","okno"],""],["Wybierz: Ich ___ Student.","bin",["bist","ist","sind"],""],["Wybierz rodzajnik: ___ Mädchen (dziewczynka)","das",["der","die","den"],"Zdrobnienia na -chen są rodzaju nijakiego."],["Jak po niemiecku „dziękuję”?","danke",["bitte","entschuldigung","tschüss"],""],["Co znaczy „das Wasser”?","woda",["ogień","mleko","chleb"],""],["Wybierz: Er ___ in Berlin. (wohnen)","wohnt",["wohne","wohnst","wohnen"],""],["Jak po niemiecku „trzy”?","drei",["zwei","vier","sechs"],""],["Co znaczy „Wie heißt du?”","Jak masz na imię?",["Ile masz lat?","Skąd jesteś?","Gdzie mieszkasz?"],""],["Wybierz: Wir ___ Freunde. (sein)","sind",["seid","ist","bin"],""]],"A2":[["Wybierz: Gestern ___ ich ins Kino gegangen.","bin",["habe","war","wurde"],"Gehen tworzy Perfekt z sein: ich bin gegangen."],["Wybierz: Ich habe Pizza ___. (essen)","gegessen",["essen","aß","isst"],""],["Co znaczy „die Rechnung” w restauracji?","rachunek",["menu","napiwek","stolik"],""],["Wybierz: Das Buch gefällt ___.","mir",["mich","ich","mein"],""],["Wybierz: Ich ___ um sieben Uhr auf. (aufstehen)","stehe",["stehst","steht","gestanden"],""],["Wybierz: Mein Bruder ist ___ als ich.","größer",["groß","am größten","größere"],""],["Wybierz: Ich sehe ___ jeden Tag. (Maria)","sie",["ihr","er","es"],""],["Co znaczy „der Bahnhof”?","dworzec",["lotnisko","port","przystanek"],""],["Wybierz: Morgen ___ ich meine Oma besuchen. (werden)","werde",["wirst","wird","wurde"],""],["Wybierz: Als Kind ___ ich auf dem Land. (leben, Präteritum)","lebte",["lebe","gelebt","leben"],""]],"B1":[["Wybierz: Wenn ich Zeit habe, ___ ich ins Fitnessstudio.","gehe",["ginge","würde gehen","gegangen"],""],["Wybierz: Wenn ich Zeit hätte, ___ ich reisen.","würde",["werde","wurde","wird"],""],["Wybierz: Es ist wichtig, dass du pünktlich ___.","bist",["sein","warst","seid"],""],["Co znaczy „obwohl”?","chociaż",["ponieważ","dlatego","podczas gdy"],""],["Wybierz: Als ich ankam, ___ sie schon gegangen.","waren",["sind","wurden","hatten"],""],["Wybierz przyimek: Ich denke ___ meine Zukunft.","an",["von","über","für"],""],["Co znaczy „trotzdem”?","mimo to",["dlatego","ponadto","podczas"],""],["Strona bierna: Das Buch ___ 1990 geschrieben.","wurde",["hat","wird","ist"],""],["Zaimek względny: Der Mann, ___ hier wohnt, ist mein Cousin.","der",["den","dem","dessen"],""],["Futur I: Ich ___ morgen kommen.","werde",["wurde","würde","wird"],""]],"B2":[["Wybierz: Wenn ich mehr Geld ___, würde ich ein Haus kaufen.","hätte",["habe","hatte","haben"],"Konjunktiv II od haben: hätte."],["Wybierz: Ich freue mich, dass du gekommen ___.","bist",["hast","wurdest","wirst"],""],["Wybierz: Wenn du mich gewarnt ___, wäre ich gegangen.","hättest",["hast","wärst","hattest"],""],["Wybierz: Ich glaube nicht, dass er recht ___.","hat",["hätte","habe","hatte"],""],["Idiom „Daumen drücken” znaczy","trzymać kciuki",["krzyczeć","się spieszyć","zrobić komuś prezent"],""],["Co znaczy „deswegen”?","dlatego",["chociaż","jednak","zanim"],""],["Wybierz: Sie hat gefragt, ___ ich komme.","ob",["dass","wenn","weil"],""],["Wybierz: Ich bin es gewohnt, früh ___.","aufzustehen",["aufstehen","aufgestanden","aufzustehe"],""],["Co znaczy „außerdem”?","poza tym",["dlatego","jednak","zanim"],""],["Wybierz: Der Brief ___ gestern geschickt. (Passiv)","wurde",["wird","hat","ist"],""]],"C1":[["Wybierz: Hätte ich das gewusst, ___ ich anders gehandelt.","hätte",["wäre","würde","habe"],""],["Co znaczy „sich bewusst sein”?","zdawać sobie sprawę",["mieć nadzieję","być zmęczonym","być zajętym"],""],["Wybierz: Kaum ___ er angekommen, begann es zu regnen.","war",["hat","wäre","wurde"],""],["Wybierz: Ich suche jemanden, der drei Sprachen ___.","spricht",["spräche","sprach","sprechen"],""],["Idiom „jemanden auf den Arm nehmen” znaczy","nabierać kogoś",["nieść kogoś na rękach","zaprosić","pomóc"],""],["Co znaczy „geschweige denn”?","nie wspominając o",["mimo że","ponieważ","chyba że"],""],["Wybierz: Er tat so, als ___ er nichts gehört.","hätte",["hat","hatte","habe"],""],["Nominalizacja: „ankommen” → „die ___”","Ankunft",["Ankommung","Angekommen","Ankömmling"],""],["Wybierz: So sehr er sich auch ___, er schaffte es nicht.","bemühte",["bemüht","bemühen","bemühst"],""],["Co znaczy „auf lange Sicht”?","na dłuższą metę",["na szybko","z daleka","z wyprzedzeniem"],""]],"C2":[["Co znaczy „um den heißen Brei herumreden”?","owijać w bawełnę",["gotować zupę","kłamać","jeść szybko"],""],["Wybierz: Wer auch immer die Wahrheit ___, soll sprechen. (kennen)","kennt",["kenne","kannte","kennen"],""],["Wybierz: Es wäre besser gewesen, nichts zu ___. (sagen)","sagen",["gesagt","sagte","sagt"],""],["Co znaczy „nichtsdestotrotz”?","mimo to",["ponadto","dlatego","podczas"],""],["Co znaczy „widerwillig”?","niechętnie",["chętnie","głośno","po cichu"],""],["Co znaczy „aus der Not eine Tugend machen”?","zrobić cnotę z konieczności",["dobrze się najeść","kogoś pocieszyć","zrobić na złość"],""],["Wybierz: Als ob ich dumm ___! (sein)","wäre",["bin","war","würde"],""],["Co znaczy „zumal”?","zwłaszcza że",["chociaż","chyba że","zanim"],""],["Wybierz: Ich wünschte, es ___ wahr. (sein)","wäre",["ist","war","wird"],""],["Co znaczy „letztendlich”?","ostatecznie",["na początku","w międzyczasie","na szczęście"],""]]},"fr":{"A1":[["Jak po francusku „dzień dobry”?","Bonjour",["Bonsoir","Au revoir","Merci"],""],["Co znaczy „la maison”?","dom",["kot","stół","okno"],""],["Wybierz: Je ___ étudiant.","suis",["es","est","sommes"],""],["Wybierz rodzajnik: ___ livre","le",["la","les","une"],""],["Jak po francusku „dziękuję”?","merci",["s'il vous plaît","pardon","salut"],""],["Co znaczy „l'eau”?","woda",["ogień","mleko","chleb"],""],["Wybierz: Elle ___ à Paris. (habiter)","habite",["habites","habitent","habitons"],""],["Jak po francusku „trzy”?","trois",["deux","quatre","six"],""],["Co znaczy „Comment tu t'appelles ?”","Jak masz na imię?",["Ile masz lat?","Skąd jesteś?","Gdzie mieszkasz?"],""],["Wybierz: Nous ___ amis. (être)","sommes",["êtes","sont","suis"],""]],"A2":[["Wybierz: Hier, je ___ allé au cinéma.","suis",["ai","étais","vais"],"Aller tworzy passé composé z être: je suis allé."],["Wybierz: J'ai ___ la pizza. (manger)","mangé",["manger","mangeais","mange"],""],["Co znaczy „l'addition” w restauracji?","rachunek",["menu","napiwek","stolik"],""],["Wybierz zaimek: Je ___ lève à sept heures.","me",["te","se","nous"],""],["Wybierz: Mon frère est ___ que moi.","plus grand",["grand plus","très grand","tant grand"],""],["Wybierz zaimek: Je vois Marie. → Je ___ vois.","la",["le","lui","les"],""],["Co znaczy „la gare”?","dworzec",["lotnisko","port","przystanek"],""],["Wybierz: Demain, je ___ voir ma grand-mère. (aller)","vais",["vas","va","allons"],"Futur proche: aller + bezokolicznik."],["Wybierz: Quand j'étais petit, j'___ à la campagne. (habiter)","habitais",["habitai","habite","habiterai"],""],["Wybierz: Il y a ___ lait dans le frigo.","du",["de la","des","un"],""]],"B1":[["Wybierz: Si j'ai le temps, ___ à la salle de sport.","j'irai",["j'irais","j'aille","je suis allé"],""],["Futur simple od „faire” (je)","ferai",["ferais","fais","fis"],""],["Wybierz: Je ___ voyager au Japon. (vouloir, conditionnel)","voudrais",["voulais","voudrai","veuille"],""],["Wybierz: J'espère que tu ___ bien. (aller)","vas",["ailles","allais","iras"],""],["Co znaczy „bien que”?","chociaż",["ponieważ","dlatego","podczas gdy"],""],["Wybierz: Quand je suis arrivé, ils ___ déjà partis.","étaient",["sont","avaient","seraient"],""],["Wybierz: Il faut que tu ___ à l'heure. (être)","sois",["es","seras","étais"],"Il faut que + subjonctif."],["Co znaczy „pourtant”?","jednak",["dlatego","ponadto","podczas"],""],["Wybierz: Ce livre ___ écrit en 1990.","a été",["a","est","avait"],""],["Zaimek względny: L'homme ___ habite ici est mon cousin.","qui",["que","dont","où"],""]],"B2":[["Wybierz: Si j'___ plus d'argent, j'achèterais une maison. (avoir)","avais",["ai","aurais","aurai"],"Si + imparfait → conditionnel présent."],["Wybierz: Je suis content que tu sois ___ me voir. (venir)","venu",["venir","venant","viens"],""],["Wybierz: Si tu m'___ prévenu, je serais venu.","avais",["as","avait","aurais"],""],["Wybierz: Je ne pense pas qu'il ___ raison. (avoir)","ait",["a","aura","avait"],""],["Idiom „poser un lapin à quelqu'un” znaczy","nie przyjść na umówione spotkanie",["dać komuś królika","się spóźnić","kogoś zaprosić"],""],["Wybierz: Il a dit qu'il ___ le lendemain. (venir)","viendrait",["viendra","vient","est venu"],""],["Co znaczy „malgré”?","mimo",["z powodu","zamiast","oprócz"],""],["Co znaczy „d'ailleurs”?","zresztą, poza tym",["dlatego","jednak","zanim"],""],["W zdaniu „Je le lui ai donné” „le” oznacza","dopełnienie bliższe (rzecz)",["dopełnienie dalsze (osobę)","podmiot","zaimek zwrotny"],""],["Konstrukcja „venir de + bezokolicznik” znaczy","właśnie coś zrobić",["zamierzać","musieć","kończyć się"],""]],"C1":[["Wybierz: Quoiqu'il ___ fatigué, il a continué. (être)","soit",["est","était","sera"],""],["Co znaczy „se rendre compte de”?","zdawać sobie sprawę",["mieć nadzieję","być zmęczonym","być zajętym"],""],["Wybierz: Si j'avais su, je ___ venu.","serais",["étais","avais","suis"],""],["Wybierz: Je cherche quelqu'un qui ___ trois langues. (parler)","parle",["parlera","parlait","parler"],""],["Idiom „se mettre en quatre” znaczy","bardzo się starać",["ustawić się w czwórkę","podzielić się","szybko uciec"],""],["Wybierz: Je vous ___ de votre réponse. (remercier)","remercie",["remercies","remercions","remercient"],""],["Wybierz: Il a fait comme s'il n'___ rien entendu.","avait",["a","aurait","ait"],""],["Wybierz: À peine ___-il arrivé qu'il s'est mis à pleuvoir.","était",["est","avait","serait"],""],["Nominalizacja: „arriver” → „l'___”","arrivée",["arrivé","arrivant","arriver"],""],["Co znaczy „à la longue”?","na dłuższą metę",["na szybko","z daleka","z wyprzedzeniem"],""]],"C2":[["Co znaczy „tourner autour du pot”?","owijać w bawełnę",["obracać garnek","gotować","wychodzić"],""],["Wybierz: Quiconque ___ la vérité, qu'il parle. (savoir)","sache",["sait","saura","savait"],""],["Wybierz: Il aurait mieux valu ne pas le ___. (dire)","dire",["dit","disant","dis"],""],["Co znaczy „néanmoins”?","mimo to",["ponadto","dlatego","podczas"],""],["Co znaczy „à contrecœur”?","niechętnie",["chętnie","głośno","po cichu"],""],["Co znaczy „faire de nécessité vertu”?","zrobić cnotę z konieczności",["dobrze się najeść","kogoś pocieszyć","zrobić na złość"],""],["Wybierz: Comme si j'___ bête ! (être)","étais",["suis","sois","fus"],""],["Co znaczy „d'autant que”?","tym bardziej że",["chociaż","chyba że","zanim"],""],["Wybierz: Si seulement c'___ vrai ! (être)","était",["est","soit","sera"],""],["Co znaczy „en fin de compte”?","koniec końców",["na początku","w międzyczasie","na szczęście"],""]]}},"T":{"en":{"A1":[["Jestem z Polski.",["I am from Poland."]],["Mam dwadzieścia lat.",["I am twenty years old.","I am twenty."]],["Jak masz na imię?",["What is your name?"]],["Mieszkam w Londynie.",["I live in London."]],["Lubię kawę.",["I like coffee."]],["Gdzie jest łazienka?",["Where is the bathroom?","Where is the toilet?"]],["To jest moja siostra.",["This is my sister.","She is my sister."]],["Mam dwa koty.",["I have two cats.","I have got two cats."]]],"A2":[["Wczoraj poszedłem do kina.",["Yesterday I went to the cinema.","I went to the cinema yesterday.","Yesterday I went to the movies.","I went to the movies yesterday."]],["Jutro będę się uczyć angielskiego.",["Tomorrow I will study English.","Tomorrow I am going to study English.","I will study English tomorrow.","I am going to study English tomorrow."]],["Wstaję codziennie o siódmej.",["I get up at seven every day.","Every day I get up at seven.","I get up every day at seven.","I get up at seven o'clock every day."]],["Czy możesz mi pomóc?",["Can you help me?","Could you help me?"]],["Ten dom jest większy niż mój.",["This house is bigger than mine.","This house is bigger than my house."]],["W zeszłym roku byłem w Londynie.",["I was in London last year.","Last year I was in London."]],["Boli mnie głowa.",["I have a headache.","My head hurts.","My head aches."]],["Chciałbym kawę z mlekiem.",["I would like a coffee with milk.","I would like coffee with milk."]]],"B1":[["Kiedy byłem dzieckiem, mieszkałem na wsi.",["When I was a child, I lived in the countryside.","When I was a child, I lived in the country.","When I was a kid, I lived in the countryside."]],["Jeśli będę miał czas, pójdę na siłownię.",["If I have time, I will go to the gym.","If I have time, I will go to the gym"]],["Myślę, że to dobry pomysł.",["I think it is a good idea.","I think that it is a good idea.","I think this is a good idea."]],["Kiedy dotarłem, oni już wyszli.",["When I arrived, they had already left.","When I got there, they had already left."]],["Ta książka została napisana w 1990 roku.",["This book was written in 1990."]],["Nie wiem, gdzie on mieszka.",["I do not know where he lives."]],["Mimo że jestem zmęczony, pracuję.",["Although I am tired, I am working.","Although I am tired, I work.","Even though I am tired, I am working.","Even though I am tired, I work."]],["Zapomniałem zadzwonić do mamy.",["I forgot to call my mother.","I forgot to call my mom.","I forgot to call my mum.","I forgot to phone my mother."]]],"B2":[["Gdybym miał więcej pieniędzy, kupiłbym dom.",["If I had more money, I would buy a house."]],["Powiedział, że przyjedzie następnego dnia.",["He said he would come the next day.","He said that he would come the next day.","He said he would arrive the next day.","He said he would come the following day."]],["Żałuję, że nie uczyłem się więcej.",["I wish I had studied more.","I regret not studying more.","I regret not having studied more."]],["Gdybyś mnie uprzedził, poszedłbym.",["If you had told me, I would have gone.","If you had warned me, I would have gone.","If you had let me know, I would have gone."]],["Nie sądzę, żeby miał rację.",["I do not think he is right.","I do not think that he is right."]],["Ważne jest, żebyś był punktualny.",["It is important that you be on time.","It is important that you are on time.","It is important for you to be on time.","It is important that you be punctual."]],["Właśnie skończyłem pracę.",["I have just finished work.","I have just finished my work.","I just finished work.","I just finished my work."]],["Chociaż padało, wyszliśmy na spacer.",["Although it was raining, we went for a walk.","Even though it was raining, we went for a walk.","Despite the rain, we went for a walk."]]],"C1":[["Im więcej się uczysz, tym więcej wiesz.",["The more you study, the more you know.","The more you learn, the more you know."]],["Ledwo wyszliśmy, zaczęło padać.",["Hardly had we left when it started to rain.","No sooner had we left than it started to rain.","Hardly had we left when it began to rain.","No sooner had we left than it began to rain."]],["Gdybym wiedział, zachowałbym się inaczej.",["Had I known, I would have acted differently.","If I had known, I would have acted differently.","Had I known, I would have behaved differently.","If I had known, I would have behaved differently."]],["Mówi się, że on zna pięć języków.",["He is said to speak five languages.","He is said to know five languages.","It is said that he speaks five languages."]],["Najwyższa pora, żebyś podjął decyzję.",["It is high time you made a decision.","It is about time you made a decision.","It is high time you made up your mind."]],["Wolałbym, żebyś tu nie palił.",["I would rather you did not smoke here."]],["Niezależnie od pogody pójdziemy w góry.",["Regardless of the weather, we will go hiking.","Regardless of the weather, we will go to the mountains.","Whatever the weather, we will go hiking."]],["Niechętnie się zgodził.",["He agreed reluctantly.","He reluctantly agreed.","He was reluctant to agree.","He agreed unwillingly."]]],"C2":[["To błogosławieństwo w nieszczęściu.",["It is a blessing in disguise.","That is a blessing in disguise."]],["Gdyby nie twoja pomoc, bym zawiódł.",["Were it not for your help, I would have failed.","If it had not been for your help, I would have failed.","Had it not been for your help, I would have failed.","Without your help, I would have failed."]],["Rzadko widywałem takie oddanie.",["Seldom have I seen such dedication.","Rarely have I seen such dedication.","Seldom have I seen such devotion.","Rarely have I seen such devotion."]],["Zachowywał się, jakby był właścicielem.",["He behaved as though he were the owner.","He behaved as if he were the owner.","He acted as though he were the owner.","He acted as if he were the owner.","He behaved as though he was the owner.","He behaved as if he was the owner."]],["Żeby nie zapomnieć, zapisał to.",["Lest he forget, he wrote it down.","So as not to forget, he wrote it down.","In order not to forget, he wrote it down.","He wrote it down so as not to forget.","He wrote it down in order not to forget.","He wrote it down lest he forget."]],["Konieczne jest, żeby przyszedł na czas.",["It is imperative that he be on time.","It is imperative that he arrive on time.","It is imperative that he come on time.","It is imperative that he is on time."]],["Dołożymy starań, by złagodzić skutki.",["We will do our best to mitigate the effects.","We will make every effort to mitigate the effects.","We will do our best to mitigate the consequences.","We will make every effort to mitigate the consequences."]],["Gdyby tego nie zrobił, byłoby gorzej.",["Had he not done it, it would have been worse.","If he had not done it, it would have been worse.","Had he not done so, it would have been worse."]]]},"it":{"A1":[["Jestem studentem.",["Sono uno studente.","Sono studente."]],["Mam dwadzieścia lat.",["Ho vent'anni.","Ho venti anni."]],["Jak masz na imię?",["Come ti chiami?"]],["Mieszkam w Rzymie.",["Abito a Roma.","Vivo a Roma."]],["Lubię kawę.",["Mi piace il caffè."]],["Gdzie jest łazienka?",["Dov'è il bagno?","Dove è il bagno?","Dov'è la toilette?"]],["To jest moja siostra.",["Questa è mia sorella.","Lei è mia sorella."]],["Mam dwa koty.",["Ho due gatti."]]],"A2":[["Wczoraj poszedłem do kina.",["Ieri sono andato al cinema.","Ieri sono andata al cinema."]],["Jutro będę się uczyć włoskiego.",["Domani studierò l'italiano.","Domani studio l'italiano.","Domani vado a studiare l'italiano."]],["Wstaję codziennie o siódmej.",["Mi alzo ogni giorno alle sette.","Ogni giorno mi alzo alle sette.","Mi alzo tutti i giorni alle sette."]],["Czy możesz mi pomóc?",["Puoi aiutarmi?","Mi puoi aiutare?"]],["Ten dom jest większy niż mój.",["Questa casa è più grande della mia."]],["Boli mnie głowa.",["Ho mal di testa.","Mi fa male la testa."]],["Chciałbym kawę z mlekiem.",["Vorrei un caffè con latte.","Vorrei un caffè con il latte."]],["Widzę ją codziennie.",["La vedo ogni giorno.","La vedo tutti i giorni."]]],"B1":[["Kiedy byłem dzieckiem, mieszkałem na wsi.",["Quando ero bambino, abitavo in campagna.","Quando ero piccolo, abitavo in campagna.","Quando ero bambino, vivevo in campagna."]],["Jeśli będę miał czas, pójdę na siłownię.",["Se ho tempo, vado in palestra.","Se avrò tempo, andrò in palestra."]],["Myślę, że to dobry pomysł.",["Penso che sia una buona idea.","Credo che sia una buona idea."]],["Kiedy dotarłem, oni już wyszli.",["Quando sono arrivato, erano già usciti.","Quando sono arrivato, loro erano già usciti.","Quando sono arrivata, erano già usciti."]],["Ta książka została napisana w 1990 roku.",["Questo libro è stato scritto nel 1990."]],["Nie wiem, gdzie on mieszka.",["Non so dove abita.","Non so dove abiti.","Non so dove viva."]],["Mimo że jestem zmęczony, pracuję.",["Anche se sono stanco, lavoro.","Sebbene sia stanco, lavoro.","Benché sia stanco, lavoro."]],["Zapomniałem zadzwonić do mamy.",["Ho dimenticato di chiamare mia madre.","Mi sono dimenticato di chiamare mia madre.","Ho dimenticato di telefonare a mia madre."]]],"B2":[["Gdybym miał więcej pieniędzy, kupiłbym dom.",["Se avessi più soldi, comprerei una casa."]],["Powiedział, że przyjedzie następnego dnia.",["Ha detto che sarebbe venuto il giorno dopo.","Ha detto che sarebbe arrivato il giorno dopo.","Disse che sarebbe venuto il giorno dopo."]],["Cieszę się, że przyszedłeś mnie odwiedzić.",["Sono contento che tu sia venuto a trovarmi.","Sono contento che tu sia venuto.","Sono felice che tu sia venuto a trovarmi."]],["Gdybyś mi powiedział, poszedłbym.",["Se me l'avessi detto, sarei andato.","Se mi avessi avvisato, sarei andato.","Se me lo avessi detto, sarei andato."]],["Nie sądzę, żeby miał rację.",["Non credo che abbia ragione.","Non credo che lui abbia ragione.","Non penso che abbia ragione."]],["Ważne jest, żebyś był punktualny.",["È importante che tu sia puntuale."]],["Właśnie skończyłem pracę.",["Ho appena finito il lavoro.","Ho appena finito di lavorare."]],["Chociaż padało, poszliśmy na spacer.",["Anche se pioveva, siamo andati a fare una passeggiata.","Nonostante piovesse, siamo andati a fare una passeggiata.","Anche se pioveva, siamo usciti a passeggiare."]]],"C1":[["Im więcej się uczysz, tym więcej wiesz.",["Più studi, più sai.","Più impari, più sai."]],["Gdybym wiedział, przyszedłbym.",["Se l'avessi saputo, sarei venuto.","Avessi saputo, sarei venuto.","Se lo avessi saputo, sarei venuto."]],["Szukamy osoby, która mówi trzema językami.",["Cerchiamo una persona che parli tre lingue."]],["Dziękuję Panu za odpowiedź. (formalnie)",["La ringrazio per la risposta.","La ringrazio della risposta."]],["Nie chodzi o to, że to trudne, tylko że nie mam czasu.",["Non è che sia difficile, è che non ho tempo."]],["Choćbyś się starał, nie uda ci się.",["Per quanto tu ci provi, non ce la farai.","Per quanto tu provi, non ce la farai."]],["Zdał sobie sprawę, że się pomylił.",["Si è accorto di aver sbagliato.","Si è reso conto di aver sbagliato.","Si è accorto di essersi sbagliato."]],["Nawet nie zadzwonił.",["Non ha neanche telefonato.","Non ha nemmeno telefonato.","Non ha neppure telefonato.","Non ha neanche chiamato.","Non ha nemmeno chiamato."]]],"C2":[["Ktokolwiek zna prawdę, niech mówi.",["Chiunque sappia la verità, parli."]],["Lepiej byłoby tego nie mówić.",["Sarebbe stato meglio non dirlo.","Sarebbe stato meglio non averlo detto."]],["Zrobił to niechętnie.",["Lo ha fatto a malincuore.","Lo fece a malincuore."]],["Jakbym był głupi!",["Come se fossi stupido!","Come se fossi scemo!","Come se fossi stupido."]],["Gdyby to była prawda!",["Magari fosse vero!","Magari fosse vera!"]],["Mimo to postanowił zostać.",["Nondimeno decise di restare.","Ciononostante decise di restare.","Comunque decise di restare.","Tuttavia decise di restare.","Nonostante tutto decise di restare.","Nondimeno ha deciso di restare.","Tuttavia ha deciso di restare."]],["Koniec końców to nie jego wina.",["In fin dei conti non è colpa sua.","Alla fine dei conti non è colpa sua.","Dopotutto non è colpa sua.","Alla fine non è colpa sua."]],["Zrobił cnotę z konieczności.",["Ha fatto di necessità virtù.","Fece di necessità virtù."]]]},"de":{"A1":[["Jestem studentem.",["Ich bin Student."]],["Mam dwadzieścia lat.",["Ich bin zwanzig Jahre alt.","Ich bin zwanzig."]],["Jak masz na imię?",["Wie heißt du?"]],["Mieszkam w Berlinie.",["Ich wohne in Berlin."]],["Lubię kawę.",["Ich mag Kaffee.","Ich mag den Kaffee."]],["Gdzie jest łazienka?",["Wo ist die Toilette?","Wo ist das Badezimmer?","Wo ist das Bad?"]],["To jest moja siostra.",["Das ist meine Schwester.","Sie ist meine Schwester."]],["Mam dwa koty.",["Ich habe zwei Katzen."]]],"A2":[["Wczoraj poszedłem do kina.",["Gestern bin ich ins Kino gegangen.","Ich bin gestern ins Kino gegangen."]],["Jutro będę się uczyć niemieckiego.",["Morgen werde ich Deutsch lernen.","Morgen lerne ich Deutsch.","Ich werde morgen Deutsch lernen."]],["Wstaję codziennie o siódmej.",["Ich stehe jeden Tag um sieben Uhr auf.","Jeden Tag stehe ich um sieben Uhr auf.","Ich stehe jeden Tag um sieben auf."]],["Czy możesz mi pomóc?",["Kannst du mir helfen?","Könntest du mir helfen?"]],["Ten dom jest większy niż mój.",["Dieses Haus ist größer als meins.","Dieses Haus ist größer als mein Haus.","Dieses Haus ist größer als meines."]],["Boli mnie głowa.",["Ich habe Kopfschmerzen.","Mir tut der Kopf weh.","Mein Kopf tut weh."]],["Chciałbym kawę z mlekiem.",["Ich möchte einen Kaffee mit Milch.","Ich hätte gern einen Kaffee mit Milch."]],["Widzę ją codziennie.",["Ich sehe sie jeden Tag.","Ich sehe sie täglich."]]],"B1":[["Kiedy byłem dzieckiem, mieszkałem na wsi.",["Als ich ein Kind war, wohnte ich auf dem Land.","Als ich Kind war, lebte ich auf dem Land.","Als ich klein war, wohnte ich auf dem Land.","Als ich Kind war, wohnte ich auf dem Land."]],["Jeśli będę miał czas, pójdę na siłownię.",["Wenn ich Zeit habe, gehe ich ins Fitnessstudio.","Wenn ich Zeit habe, werde ich ins Fitnessstudio gehen."]],["Myślę, że to dobry pomysł.",["Ich finde, das ist eine gute Idee.","Ich denke, das ist eine gute Idee.","Ich glaube, das ist eine gute Idee."]],["Kiedy dotarłem, oni już wyszli.",["Als ich ankam, waren sie schon gegangen.","Als ich ankam, waren sie schon weg.","Als ich ankam, waren sie schon weggegangen."]],["Ta książka została napisana w 1990 roku.",["Dieses Buch wurde 1990 geschrieben.","Das Buch wurde 1990 geschrieben."]],["Nie wiem, gdzie on mieszka.",["Ich weiß nicht, wo er wohnt."]],["Mimo że jestem zmęczony, pracuję.",["Obwohl ich müde bin, arbeite ich."]],["Zapomniałem zadzwonić do mamy.",["Ich habe vergessen, meine Mutter anzurufen.","Ich habe vergessen, meine Mama anzurufen."]]],"B2":[["Gdybym miał więcej pieniędzy, kupiłbym dom.",["Wenn ich mehr Geld hätte, würde ich ein Haus kaufen.","Hätte ich mehr Geld, würde ich ein Haus kaufen.","Wenn ich mehr Geld hätte, kaufte ich ein Haus."]],["Powiedział, że przyjedzie następnego dnia.",["Er sagte, dass er am nächsten Tag kommen würde.","Er sagte, er würde am nächsten Tag kommen.","Er sagte, dass er am nächsten Tag kommt.","Er sagte, er komme am nächsten Tag."]],["Cieszę się, że przyszedłeś.",["Ich freue mich, dass du gekommen bist.","Ich freue mich, dass du mich besucht hast."]],["Gdybyś mnie ostrzegł, poszedłbym.",["Wenn du mich gewarnt hättest, wäre ich gegangen.","Wenn du es mir gesagt hättest, wäre ich gegangen.","Hättest du mich gewarnt, wäre ich gegangen."]],["Nie sądzę, żeby miał rację.",["Ich glaube nicht, dass er recht hat.","Ich denke nicht, dass er recht hat."]],["Ważne jest, żebyś był punktualny.",["Es ist wichtig, dass du pünktlich bist."]],["Właśnie skończyłem pracę.",["Ich habe gerade die Arbeit beendet.","Ich habe gerade meine Arbeit beendet.","Ich bin gerade mit der Arbeit fertig geworden.","Ich bin gerade mit der Arbeit fertig."]],["Chociaż padało, poszliśmy na spacer.",["Obwohl es regnete, gingen wir spazieren.","Obwohl es geregnet hat, sind wir spazieren gegangen.","Trotz des Regens gingen wir spazieren."]]],"C1":[["Im więcej się uczysz, tym więcej wiesz.",["Je mehr du lernst, desto mehr weißt du.","Je mehr du lernst, umso mehr weißt du."]],["Ledwo przyjechał, zaczęło padać.",["Kaum war er angekommen, begann es zu regnen.","Kaum war er da, fing es an zu regnen.","Kaum war er angekommen, fing es an zu regnen."]],["Gdybym to wiedział, przyszedłbym.",["Hätte ich das gewusst, wäre ich gekommen.","Wenn ich das gewusst hätte, wäre ich gekommen."]],["Szukamy kogoś, kto mówi trzema językami.",["Wir suchen jemanden, der drei Sprachen spricht.","Wir suchen eine Person, die drei Sprachen spricht."]],["Dziękuję Panu za odpowiedź. (formalnie)",["Ich danke Ihnen für Ihre Antwort.","Vielen Dank für Ihre Antwort."]],["Nie chodzi o to, że to trudne, tylko że nie mam czasu.",["Es ist nicht so, dass es schwierig ist, sondern dass ich keine Zeit habe.","Es liegt nicht daran, dass es schwierig ist, sondern daran, dass ich keine Zeit habe."]],["Jakkolwiek się starał, nie udało mu się.",["So sehr er sich auch bemühte, er schaffte es nicht.","So sehr er sich auch anstrengte, er schaffte es nicht.","Egal, wie sehr er sich bemühte, er schaffte es nicht."]],["Zachowywał się, jakby nic nie słyszał.",["Er tat so, als hätte er nichts gehört.","Er tat, als hätte er nichts gehört.","Er tat so, als ob er nichts gehört hätte.","Er tat so, als habe er nichts gehört."]]],"C2":[["Ktokolwiek zna prawdę, niech mówi.",["Wer auch immer die Wahrheit kennt, soll sprechen.","Wer die Wahrheit kennt, soll sprechen."]],["Lepiej było nic nie mówić.",["Es wäre besser gewesen, nichts zu sagen.","Es wäre besser gewesen, das nicht zu sagen."]],["Zrobił to niechętnie.",["Er tat es widerwillig.","Er hat es widerwillig getan."]],["Jakbym był głupi!",["Als ob ich dumm wäre!","Als wäre ich dumm!"]],["Mimo to postanowił zostać.",["Nichtsdestotrotz beschloss er zu bleiben.","Trotzdem beschloss er zu bleiben.","Dennoch beschloss er zu bleiben.","Nichtsdestoweniger beschloss er zu bleiben."]],["Zrobił cnotę z konieczności.",["Er machte aus der Not eine Tugend.","Sie machte aus der Not eine Tugend.","Er hat aus der Not eine Tugend gemacht."]],["Koniec końców to nie jego wina.",["Letztendlich ist es nicht seine Schuld.","Letzten Endes ist es nicht seine Schuld.","Am Ende ist es nicht seine Schuld.","Schlussendlich ist es nicht seine Schuld."]],["Owijał w bawełnę.",["Er redete um den heißen Brei herum.","Er hat um den heißen Brei herumgeredet."]]]},"fr":{"A1":[["Jestem studentem.",["Je suis étudiant.","Je suis étudiante."]],["Mam dwadzieścia lat.",["J'ai vingt ans."]],["Jak masz na imię?",["Comment tu t'appelles ?","Comment t'appelles-tu ?"]],["Mieszkam w Paryżu.",["J'habite à Paris."]],["Lubię kawę.",["J'aime le café.","J'aime bien le café."]],["Gdzie jest łazienka?",["Où est la salle de bain ?","Où est la salle de bains ?","Où sont les toilettes ?","Où est la toilette ?"]],["To jest moja siostra.",["C'est ma sœur.","Voici ma sœur.","C'est ma soeur."]],["Mam dwa koty.",["J'ai deux chats."]]],"A2":[["Wczoraj poszedłem do kina.",["Hier, je suis allé au cinéma.","Hier, je suis allée au cinéma.","Je suis allé au cinéma hier."]],["Jutro będę się uczyć francuskiego.",["Demain, je vais étudier le français.","Demain, j'étudierai le français.","Demain, j'apprendrai le français.","Demain, je vais apprendre le français."]],["Wstaję codziennie o siódmej.",["Je me lève tous les jours à sept heures.","Je me lève à sept heures tous les jours."]],["Czy możesz mi pomóc?",["Peux-tu m'aider ?","Tu peux m'aider ?","Pouvez-vous m'aider ?"]],["Ten dom jest większy niż mój.",["Cette maison est plus grande que la mienne."]],["Boli mnie głowa.",["J'ai mal à la tête."]],["Chciałbym kawę z mlekiem.",["Je voudrais un café au lait.","Je voudrais un café avec du lait.","Je souhaiterais un café au lait."]],["Widzę ją codziennie.",["Je la vois tous les jours.","Je la vois chaque jour."]]],"B1":[["Kiedy byłem dzieckiem, mieszkałem na wsi.",["Quand j'étais enfant, j'habitais à la campagne.","Quand j'étais petit, j'habitais à la campagne."]],["Jeśli będę miał czas, pójdę na siłownię.",["Si j'ai le temps, j'irai à la salle de sport.","Si j'ai le temps, je vais à la salle de sport.","Si j'ai le temps, j'irai à la salle de gym."]],["Myślę, że to dobry pomysł.",["Je pense que c'est une bonne idée.","Je crois que c'est une bonne idée."]],["Kiedy dotarłem, oni już wyszli.",["Quand je suis arrivé, ils étaient déjà partis.","Quand je suis arrivée, ils étaient déjà partis."]],["Ta książka została napisana w 1990 roku.",["Ce livre a été écrit en 1990."]],["Nie wiem, gdzie on mieszka.",["Je ne sais pas où il habite."]],["Mimo że jestem zmęczony, pracuję.",["Bien que je sois fatigué, je travaille.","Bien que je sois fatiguée, je travaille.","Même si je suis fatigué, je travaille."]],["Zapomniałem zadzwonić do mamy.",["J'ai oublié d'appeler ma mère.","J'ai oublié de téléphoner à ma mère.","J'ai oublié d'appeler maman."]]],"B2":[["Gdybym miał więcej pieniędzy, kupiłbym dom.",["Si j'avais plus d'argent, j'achèterais une maison."]],["Powiedział, że przyjedzie następnego dnia.",["Il a dit qu'il viendrait le lendemain.","Il a dit qu'il arriverait le lendemain.","Il a dit qu'il viendrait le jour suivant."]],["Cieszę się, że przyszedłeś mnie odwiedzić.",["Je suis content que tu sois venu me voir.","Je suis content que tu sois venu.","Je suis ravi que tu sois venu."]],["Gdybyś mnie uprzedził, poszedłbym.",["Si tu m'avais prévenu, j'y serais allé.","Si tu m'avais prévenu, je serais allé.","Si tu m'avais prévenu, j'aurais pu venir."]],["Nie sądzę, żeby miał rację.",["Je ne pense pas qu'il ait raison.","Je ne crois pas qu'il ait raison."]],["Ważne jest, żebyś był punktualny.",["Il est important que tu sois à l'heure.","Il est important que tu sois ponctuel."]],["Właśnie skończyłem pracę.",["Je viens de finir le travail.","Je viens de terminer mon travail.","Je viens de finir mon travail.","Je viens de terminer le travail."]],["Mimo deszczu wyszliśmy na spacer.",["Malgré la pluie, nous sommes allés nous promener.","Malgré la pluie, nous sommes sortis nous promener.","Bien qu'il ait plu, nous sommes allés nous promener."]]],"C1":[["Im więcej się uczysz, tym więcej wiesz.",["Plus tu étudies, plus tu sais.","Plus tu apprends, plus tu sais."]],["Ledwo przyjechał, zaczęło padać.",["À peine était-il arrivé qu'il s'est mis à pleuvoir.","À peine était-il arrivé qu'il a commencé à pleuvoir.","Il était à peine arrivé qu'il s'est mis à pleuvoir."]],["Gdybym wiedział, przyszedłbym.",["Si j'avais su, je serais venu.","Si j'avais su, je serais venue."]],["Szukamy kogoś, kto mówi trzema językami.",["Nous cherchons quelqu'un qui parle trois langues.","Nous cherchons une personne qui parle trois langues."]],["Dziękuję Panu za odpowiedź. (formalnie)",["Je vous remercie de votre réponse.","Je vous remercie pour votre réponse."]],["Nie chodzi o to, że to trudne, tylko że nie mam czasu.",["Ce n'est pas que ce soit difficile, c'est que je n'ai pas le temps.","Ce n'est pas que ce soit difficile, mais je n'ai pas le temps."]],["Zdał sobie sprawę, że się pomylił.",["Il s'est rendu compte qu'il s'était trompé.","Il a réalisé qu'il s'était trompé.","Il s'est aperçu qu'il s'était trompé."]],["Zachowywał się, jakby nic nie słyszał.",["Il a fait comme s'il n'avait rien entendu.","Il a fait semblant de n'avoir rien entendu.","Il a fait semblant de ne rien avoir entendu."]]],"C2":[["Ktokolwiek zna prawdę, niech mówi.",["Quiconque sait la vérité, qu'il parle.","Que celui qui sait la vérité parle.","Quiconque connaît la vérité, qu'il parle.","Que celui qui connaît la vérité parle."]],["Lepiej było tego nie mówić.",["Il aurait mieux valu ne pas le dire.","Il eût mieux valu ne pas le dire.","Il aurait mieux valu ne rien dire."]],["Zrobił to niechętnie.",["Il l'a fait à contrecœur.","Il l'a fait à contre-cœur."]],["Jakbym był głupi!",["Comme si j'étais bête !","Comme si j'étais idiot !","Comme si j'étais stupide !"]],["Gdyby tylko to była prawda!",["Si seulement c'était vrai !","Si seulement c'était vrai."]],["Mimo to postanowił zostać.",["Néanmoins, il a décidé de rester.","Pourtant, il a décidé de rester.","Malgré tout, il a décidé de rester.","Quand même, il a décidé de rester.","Cependant, il a décidé de rester.","Toutefois, il a décidé de rester."]],["Zrobił cnotę z konieczności.",["Il a fait de nécessité vertu.","Il fit de nécessité vertu."]],["Koniec końców to nie jego wina.",["En fin de compte, ce n'est pas sa faute.","Au bout du compte, ce n'est pas sa faute.","Finalement, ce n'est pas sa faute.","Après tout, ce n'est pas sa faute.","En définitive, ce n'est pas sa faute."]]]}},"G":{"en":{"A1":[["I ___ a student.","be","am","Jestem studentem."],["She ___ from Poland.","be","is","Ona jest z Polski."],["They ___ two cats.","have","have","Oni mają dwa koty."],["He ___ coffee every morning.","drink","drinks","On pije kawę każdego ranka."],["We ___ in London.","live","live","Mieszkamy w Londynie."],["There ___ a book on the table.","be","is","Na stole jest książka."],["I ___ like tea.","do not","do not|don't","Nie lubię herbaty."],["___ you speak English?","do","Do","Czy mówisz po angielsku?"]],"A2":[["Yesterday I ___ to the cinema.","go","went","Wczoraj poszedłem do kina."],["She ___ TV when I called.","watch","was watching","Oglądała telewizję, kiedy zadzwoniłem."],["I ___ visit Rome next year.","plan","am going to","Zamierzam odwiedzić Rzym w przyszłym roku."],["This bag is ___ than that one.","cheap","cheaper","Ta torba jest tańsza niż tamta."],["There isn't ___ milk.","","any","Nie ma mleka."],["How ___ apples do you want?","many / much","many","Ile jabłek chcesz?"],["He ___ a letter now.","write","is writing","On teraz pisze list."],["I haven't seen him ___ Monday.","since / for","since","Nie widziałem go od poniedziałku."]],"B1":[["If it rains, we ___ at home.","stay","will stay","Jeśli będzie padać, zostaniemy w domu."],["This book ___ by a famous author.","write (bierna)","was written","Ta książka została napisana przez znanego autora."],["I ___ here for ten years.","live","have lived|have been living","Mieszkam tu od dziesięciu lat."],["You ___ wear a seat belt.","obowiązek","must|have to","Musisz zapiąć pas."],["I'm used to ___ early.","get up","getting up","Przywykłem do wczesnego wstawania."],["The man ___ lives next door is a doctor.","who / which","who|that","Mężczyzna, który mieszka obok, jest lekarzem."],["He ___ for two hours when I arrived.","wait","had been waiting","Czekał od dwóch godzin, kiedy przyjechałem."],["She asked me where I ___.","live","lived","Zapytała mnie, gdzie mieszkam."]],"B2":[["If I ___ rich, I would travel the world.","be","were|was","Gdybym był bogaty, podróżowałbym po świecie."],["I wish I ___ more time.","have","had","Chciałbym mieć więcej czasu."],["If she had studied, she ___ the exam.","pass","would have passed","Gdyby się uczyła, zdałaby egzamin."],["He suggested ___ a taxi.","take","taking","Zasugerował wzięcie taksówki."],["By next June, they ___ married for ten years.","be","will have been","W przyszłym czerwcu będą małżeństwem od dziesięciu lat."],["She denied ___ the money.","take","taking","Zaprzeczyła, że wzięła pieniądze."],["Not only ___ he late, but he also forgot the documents.","be","was","Nie tylko się spóźnił, ale też zapomniał dokumentów."],["The report is ___ to be finished by Friday.","suppose","supposed","Raport ma być skończony do piątku."]],"C1":[["Had I known, I ___ differently.","act","would have acted","Gdybym wiedział, postąpiłbym inaczej."],["Hardly ___ he arrived when it started to rain.","have","had","Ledwo przyjechał, zaczęło padać."],["It's high time you ___ a decision.","make","made","Najwyższa pora podjąć decyzję."],["She is said ___ five languages.","speak","to speak","Mówi się, że zna pięć języków."],["No sooner had we left ___ the storm began.","","than","Ledwo wyszliśmy, zaczęła się burza."],["I'd rather you ___ smoke here.","do not","did not|didn't","Wolałbym, żebyś tu nie palił."],["___ the weather, we'll go hiking.","niezależnie od","Regardless of","Niezależnie od pogody pójdziemy w góry."],["He is reluctant ___ the offer.","accept","to accept","Niechętnie przyjmuje ofertę."]],"C2":[["Were it not for your help, I ___ failed.","","would have","Gdyby nie twoja pomoc, bym zawiódł."],["Little ___ she know about the surprise.","","did","Niewiele wiedziała o niespodziance."],["Seldom ___ I seen such dedication.","have","have","Rzadko widziałem takie oddanie."],["He behaved as though he ___ the owner.","be","were|was","Zachowywał się, jakby był właścicielem."],["It is imperative that he ___ on time.","be","be","Konieczne, żeby był na czas."],["Lest we ___, we wrote it down.","forget","forget","Żebyśmy nie zapomnieli, zapisaliśmy to."],["Should you ___ any questions, please call.","have","have","Gdybyś miał pytania, zadzwoń."],["The new law will ___ the effects of inflation.","mitigate","mitigate","Nowe prawo złagodzi skutki inflacji."]]},"it":{"A1":[["Io ___ studente.","essere","sono","Jestem studentem."],["Lei ___ a Roma.","abitare","abita","Ona mieszka w Rzymie."],["Noi ___ amici.","essere","siamo","Jesteśmy przyjaciółmi."],["Tu ___ un caffè.","volere","vuoi","Chcesz kawę."],["Loro ___ due gatti.","avere","hanno","Oni mają dwa koty."],["Mi ___ il caffè.","piacere","piace","Lubię kawę."],["Io ___ vent'anni.","avere","ho","Mam dwadzieścia lat."],["Il bambino ___ il latte.","bere","beve","Dziecko pije mleko."]],"A2":[["Ieri io ___ al cinema.","andare","sono andato|sono andata","Wczoraj poszedłem do kina."],["Ho ___ la pizza.","mangiare","mangiato","Zjadłem pizzę."],["Io ___ alle sette.","svegliarsi","mi sveglio","Budzę się o siódmej."],["Mario è ___ di Luca.","alto","più alto","Mario jest wyższy od Luki."],["Domani ___ a trovare mia nonna.","andare","vado","Jutro odwiedzę babcię."],["Quando ero piccolo, ___ in campagna.","abitare","abitavo","Kiedy byłem mały, mieszkałem na wsi."],["Vedo Maria. ___ vedo ogni giorno.","","La","Widzę Marię. Widzę ją codziennie."],["Loro ___ il treno ogni mattina.","prendere","prendono","Oni biorą pociąg każdego ranka."]],"B1":[["Se ho tempo, ___ in palestra.","andare","vado","Jeśli będę miał czas, pójdę na siłownię."],["Domani io ___ il lavoro.","finire (futuro)","finirò","Jutro skończę pracę."],["Io ___ viaggiare in Giappone.","volere (condizionale)","vorrei","Chciałbym pojechać do Japonii."],["Spero che tu ___ bene.","stare (congiuntivo)","stia","Mam nadzieję, że masz się dobrze."],["Quando sono arrivato, loro ___ già usciti.","essere","erano","Kiedy przyjechałem, oni już wyszli."],["Il libro ___ scritto nel 1990.","essere (passivo)","è stato","Książka została napisana w 1990."],["L'uomo ___ abita qui è mio cugino.","","che","Mężczyzna, który tu mieszka, jest moim kuzynem."],["Penso ___ mio futuro.","a + il","al","Myślę o mojej przyszłości."]],"B2":[["Se ___ più soldi, comprerei una casa.","avere (congiuntivo)","avessi","Gdybym miał więcej pieniędzy, kupiłbym dom."],["Sono contento che tu sia ___.","venire","venuto","Cieszę się, że przyszedłeś."],["Se me l'avessi detto, ___ andato.","essere","sarei","Gdybyś mi powiedział, poszedłbym."],["Non credo che lui ___ ragione.","avere","abbia","Nie sądzę, żeby miał rację."],["Ha detto che ___ il giorno dopo.","venire (condizionale passato)","sarebbe venuto","Powiedział, że przyjdzie następnego dnia."],["È importante che tu ___ puntuale.","essere","sia","Ważne, żebyś był punktualny."],["___ pioveva, siamo usciti.","chociaż","Anche se","Chociaż padało, wyszliśmy."],["Sto ___ uscire.","","per","Zaraz wychodzę."]],"C1":[["Benché ___ stanco, ha continuato.","essere (congiuntivo)","fosse","Chociaż był zmęczony, kontynuował."],["Avessi saputo, ___ venuto.","essere","sarei","Gdybym wiedział, przyszedłbym."],["Cerco una persona che ___ tre lingue.","parlare","parli","Szukam osoby, która mówi trzema językami."],["___ ringrazio per la risposta.","formalnie","La","Dziękuję Panu/Pani za odpowiedź."],["Per quanto tu ___, non ce la farai.","provare","provi","Choćbyś próbował, nie dasz rady."],["___ ha telefonato.","nawet nie","Neanche|Nemmeno|Neppure","Nawet nie zadzwonił."],["Si è ___ di aver sbagliato.","accorgersi","accorto","Zauważył, że się pomylił."],["Se avesse studiato, ___ passato l'esame.","avere","avrebbe","Gdyby się uczył, zdałby egzamin."]],"C2":[["Chiunque ___ la verità, parli.","sapere","sappia","Ktokolwiek zna prawdę, niech mówi."],["Magari ___ vero!","essere","fosse","Gdyby to była prawda!"],["Come se ___ stupido!","essere","fossi","Jakbym był głupi!"],["Sarebbe stato meglio non averlo ___.","dire","detto","Lepiej byłoby tego nie mówić."],["L'ha fatto ___.","niechętnie","a malincuore","Zrobił to niechętnie."],["___ che piove, restiamo a casa.","skoro","Dato|Visto","Skoro pada, zostajemy w domu."],["Ha fatto di necessità ___.","","virtù","Zrobił cnotę z konieczności."],["Non l'avrei fatto, ___ me l'avessi chiesto.","nawet gdybyś","anche se","Nie zrobiłbym tego, nawet gdybyś mnie prosił."]]},"de":{"A1":[["Ich ___ Student.","sein","bin","Jestem studentem."],["Er ___ in Berlin.","wohnen","wohnt","On mieszka w Berlinie."],["Wir ___ Freunde.","sein","sind","Jesteśmy przyjaciółmi."],["Sie (ona) ___ zwei Katzen.","haben","hat","Ona ma dwa koty."],["Du ___ Kaffee.","trinken","trinkst","Pijesz kawę."],["___ du Deutsch?","sprechen","Sprichst","Mówisz po niemiecku?"],["Ich ___ keine Zeit.","haben","habe","Nie mam czasu."],["Das Mädchen ___ gern.","lesen","liest","Dziewczynka lubi czytać."]],"A2":[["Gestern ___ ich ins Kino gegangen.","sein","bin","Wczoraj poszedłem do kina."],["Ich habe Pizza ___.","essen","gegessen","Zjadłem pizzę."],["Ich ___ um sieben Uhr auf.","aufstehen","stehe","Wstaję o siódmej."],["Mein Bruder ist ___ als ich.","groß","größer","Mój brat jest wyższy ode mnie."],["Morgen ___ ich meine Oma besuchen.","werden","werde","Jutro odwiedzę babcię."],["Als Kind ___ ich auf dem Land.","leben (Präteritum)","lebte","Jako dziecko mieszkałem na wsi."],["Das Buch gefällt ___.","ja","mir","Podoba mi się ta książka."],["Ich sehe ___ jeden Tag. (Maria)","","sie","Widzę ją codziennie."]],"B1":[["Wenn ich Zeit habe, ___ ich ins Fitnessstudio.","gehen","gehe","Jak mam czas, idę na siłownię."],["Wenn ich Zeit hätte, ___ ich reisen.","werden","würde","Gdybym miał czas, podróżowałbym."],["Als ich ankam, ___ sie schon gegangen.","sein","waren","Kiedy przyjechałem, już poszli."],["Ich denke ___ meine Zukunft.","","an","Myślę o mojej przyszłości."],["Das Buch ___ 1990 geschrieben.","werden (Passiv)","wurde","Książka została napisana w 1990."],["Der Mann, ___ hier wohnt, ist mein Cousin.","","der","Mężczyzna, który tu mieszka, jest moim kuzynem."],["___ ich müde bin, arbeite ich.","chociaż","Obwohl","Chociaż jestem zmęczony, pracuję."],["Ich habe vergessen, dich ___.","anrufen","anzurufen","Zapomniałem do ciebie zadzwonić."]],"B2":[["Wenn ich mehr Geld ___, würde ich ein Haus kaufen.","haben","hätte","Gdybym miał więcej pieniędzy, kupiłbym dom."],["Ich freue mich, dass du gekommen ___.","sein","bist","Cieszę się, że przyszedłeś."],["Wenn du mich gewarnt ___, wäre ich gegangen.","haben","hättest","Gdybyś mnie ostrzegł, poszedłbym."],["Ich glaube nicht, dass er recht ___.","haben","hat","Nie sądzę, że ma rację."],["Sie hat gefragt, ___ ich komme.","","ob","Zapytała, czy przyjdę."],["Ich bin es gewohnt, früh ___.","aufstehen","aufzustehen","Jestem przyzwyczajony do wczesnego wstawania."],["Der Brief ___ gestern geschickt.","werden (Passiv)","wurde","List został wysłany wczoraj."],["Ich wünschte, ich ___ mehr Zeit.","haben","hätte","Chciałbym mieć więcej czasu."]],"C1":[["Hätte ich das gewusst, ___ ich anders gehandelt.","haben","hätte","Gdybym to wiedział, postąpiłbym inaczej."],["Kaum ___ er angekommen, begann es zu regnen.","sein","war","Ledwo przyjechał, zaczęło padać."],["Er tat so, als ___ er nichts gehört.","haben","hätte","Zachowywał się, jakby nic nie słyszał."],["So sehr er sich auch ___, er schaffte es nicht.","bemühen","bemühte","Jakkolwiek się starał, nie udało mu się."],["Ich suche jemanden, der drei Sprachen ___.","sprechen","spricht","Szukam kogoś, kto mówi trzema językami."],["Ich ___ Ihnen für Ihre Antwort.","danken","danke","Dziękuję za odpowiedź."],["Die ___ des Zuges ist um acht Uhr.","ankommen","Ankunft","Przyjazd pociągu jest o ósmej."],["Wäre ich früher gekommen, ___ ich ihn getroffen.","haben","hätte","Gdybym przyszedł wcześniej, spotkałbym go."]],"C2":[["Wer auch immer die Wahrheit ___, soll sprechen.","kennen","kennt","Ktokolwiek zna prawdę, niech mówi."],["Es wäre besser gewesen, nichts zu ___.","sagen","sagen","Lepiej było nic nie mówić."],["Als ob ich dumm ___!","sein","wäre","Jakbym był głupi!"],["Er tat es ___.","niechętnie","widerwillig","Zrobił to niechętnie."],["Er machte aus der Not eine ___.","","Tugend","Zrobił cnotę z konieczności."],["___ beschloss er zu bleiben.","mimo to","Trotzdem|Dennoch|Nichtsdestotrotz","Mimo to postanowił zostać."],["Ich wünschte, es ___ wahr.","sein","wäre","Chciałbym, żeby to była prawda."],["Wäre er pünktlich ___, hätten wir den Zug erreicht.","sein","gewesen","Gdyby był punktualny, zdążylibyśmy na pociąg."]]},"fr":{"A1":[["Je ___ étudiant.","être","suis","Jestem studentem."],["Elle ___ à Paris.","habiter","habite","Ona mieszka w Paryżu."],["Nous ___ amis.","être","sommes","Jesteśmy przyjaciółmi."],["Ils ___ deux chats.","avoir","ont","Oni mają dwa koty."],["Tu ___ du café.","boire","bois","Pijesz kawę."],["J'___ vingt ans.","avoir","ai","Mam dwadzieścia lat."],["___-vous anglais ?","parler","Parlez","Czy mówi Pan/Pani po angielsku?"],["C'est ___ maison. (moja)","","ma","To jest mój dom."]],"A2":[["Hier, je ___ allé au cinéma.","être","suis","Wczoraj poszedłem do kina."],["J'ai ___ la pizza.","manger","mangé","Zjadłem pizzę."],["Je ___ lève à sept heures.","","me","Wstaję o siódmej."],["Mon frère est ___ que moi.","grand","plus grand","Mój brat jest wyższy ode mnie."],["Demain, je ___ voir ma grand-mère.","aller","vais","Jutro odwiedzę babcię."],["Quand j'étais petit, j'___ à la campagne.","habiter","habitais","Kiedy byłem mały, mieszkałem na wsi."],["Je vois Marie. Je ___ vois tous les jours.","","la","Widzę Marię. Widzę ją codziennie."],["Il y a ___ lait dans le frigo.","","du","W lodówce jest mleko."]],"B1":[["Si j'ai le temps, j'___ à la salle de sport.","aller","irai","Jeśli będę miał czas, pójdę na siłownię."],["Demain, je ___ mes devoirs.","faire (futur)","ferai","Jutro odrobię zadanie."],["Je ___ voyager au Japon.","vouloir (conditionnel)","voudrais","Chciałbym podróżować do Japonii."],["Il faut que tu ___ à l'heure.","être (subjonctif)","sois","Musisz być na czas."],["Quand je suis arrivé, ils ___ déjà partis.","être","étaient","Kiedy przyjechałem, już wyszli."],["Ce livre ___ écrit en 1990.","être (passif)","a été","Ta książka została napisana w 1990."],["L'homme ___ habite ici est mon cousin.","","qui","Mężczyzna, który tu mieszka, jest moim kuzynem."],["___ je sois fatigué, je travaille.","chociaż","Bien que","Chociaż jestem zmęczony, pracuję."]],"B2":[["Si j'___ plus d'argent, j'achèterais une maison.","avoir","avais","Gdybym miał więcej pieniędzy, kupiłbym dom."],["Je suis content que tu sois ___.","venir","venu","Cieszę się, że przyszedłeś."],["Si tu m'___ prévenu, je serais venu.","avoir","avais","Gdybyś mnie uprzedził, przyszedłbym."],["Je ne pense pas qu'il ___ raison.","avoir (subjonctif)","ait","Nie sądzę, żeby miał rację."],["Il a dit qu'il ___ le lendemain.","venir (conditionnel)","viendrait","Powiedział, że przyjdzie następnego dnia."],["Je ___ de finir mon travail.","venir","viens","Właśnie skończyłem pracę."],["Il est important que tu ___ ponctuel.","être","sois","Ważne, żebyś był punktualny."],["___ la pluie, nous sommes sortis.","mimo","Malgré","Mimo deszczu wyszliśmy."]],"C1":[["Quoiqu'il ___ fatigué, il a continué.","être (subjonctif)","soit","Chociaż był zmęczony, kontynuował."],["Si j'avais su, je ___ venu.","être","serais","Gdybym wiedział, przyszedłbym."],["Je cherche quelqu'un qui ___ trois langues.","parler","parle","Szukam kogoś, kto mówi trzema językami."],["Il a fait comme s'il n'___ rien entendu.","avoir","avait","Zachowywał się, jakby nic nie słyszał."],["À peine ___-il arrivé qu'il s'est mis à pleuvoir.","être","était","Ledwo przyjechał, zaczęło padać."],["Je vous ___ de votre réponse.","remercier","remercie","Dziękuję za odpowiedź."],["Il s'est rendu ___ de son erreur.","","compte","Zdał sobie sprawę ze swojego błędu."],["Quoi que tu ___, je te soutiendrai.","faire (subjonctif)","fasses","Cokolwiek zrobisz, wesprę cię."]],"C2":[["Quiconque ___ la vérité, qu'il parle.","savoir (subjonctif)","sache","Ktokolwiek zna prawdę, niech mówi."],["Il aurait mieux valu ne pas le ___.","dire","dire","Lepiej było tego nie mówić."],["Comme si j'___ bête !","être","étais","Jakbym był głupi!"],["Si seulement c'___ vrai !","être","était","Gdyby tylko to była prawda!"],["Il l'a fait à ___.","niechętnie","contrecœur|contre-cœur","Zrobił to niechętnie."],["Il a fait de nécessité ___.","","vertu","Zrobił cnotę z konieczności."],["___, il a décidé de rester.","mimo to","Néanmoins|Pourtant|Cependant|Toutefois","Mimo to postanowił zostać."],["En fin de ___, ce n'est pas sa faute.","","compte","Koniec końców to nie jego wina."]]}}};
  Object.assign(QUIZ, EXTRA.Q);
  Object.assign(TRANS, EXTRA.T);
  const GAPS = EXTRA.G;

  /* ---------- STYL ---------- */
  const style = document.createElement("style");
  style.textContent = `
  .ld-ex2-tabs{display:flex;gap:6px;padding:5px;border-radius:14px;background:var(--surface-secondary,rgba(128,128,128,.12));margin:0 0 22px}
  .ld-ex2-tabs button{flex:1;border:0;background:transparent;color:var(--muted);font:inherit;font-size:14px;font-weight:600;padding:11px 14px;border-radius:10px;cursor:pointer;transition:background .2s,color .2s}
  .ld-ex2-tabs button.is-active{background:var(--surface,#fff);color:var(--text);box-shadow:0 2px 8px rgba(0,0,0,.08)}
  .ld-ex2-field{display:flex;flex-direction:column;gap:6px;margin-top:14px}
  .ld-ex2-field label{font-size:13px;font-weight:600;color:var(--text)}
  .ld-ex2-field select{min-height:48px;padding:0 14px;border:1px solid var(--border);border-radius:12px;background:var(--surface);color:var(--text);font:inherit;font-size:14px}
  .ld-ex2-chips{display:flex;flex-wrap:wrap;gap:8px}
  .ld-ex2-chips button{border:1px solid var(--border);background:var(--surface);color:var(--text);font:inherit;font-size:14px;font-weight:600;padding:10px 18px;border-radius:12px;cursor:pointer;transition:all .2s}
  .ld-ex2-chips button.is-selected{border-color:var(--accent);background:var(--accent-soft);color:var(--accent)}
  .ld-ex2-note{margin:14px 0 0;font-size:13px;color:var(--muted);line-height:1.6}
  .ld-ex2-empty{padding:26px 10px;text-align:center;color:var(--muted);font-size:14px;line-height:1.7}
  .ld-language-option[disabled]{opacity:.45;cursor:not-allowed}
  .ld-language-option .ld-ex2-soon{font-size:10px;font-weight:700;letter-spacing:.5px;text-transform:uppercase;color:var(--muted)}
  .ld-ex2-hint{margin:0 0 4px;font-size:13px;color:var(--muted)}
  .ld-ex2-options{display:grid;gap:10px;width:100%;margin-top:22px}
  .ld-ex2-option{display:flex;align-items:center;gap:14px;width:100%;box-sizing:border-box;min-height:56px;padding:12px 16px;border:1px solid var(--border);border-radius:13px;background:var(--surface);color:var(--text);font:inherit;font-size:15px;text-align:left;cursor:pointer;transition:background .2s,border-color .2s,transform .2s}
  .ld-ex2-option>span{flex:0 0 28px;height:28px;display:grid;place-items:center;border-radius:8px;background:var(--surface-secondary,rgba(128,128,128,.14));font-size:12px;font-weight:700;color:var(--muted)}
  .ld-ex2-option:not(:disabled):hover{border-color:var(--accent);transform:translateY(-1px)}
  .ld-ex2-option:disabled{cursor:default}
  .ld-ex2-option.is-correct{background:rgba(69,185,149,.13);border-color:#45b995}
  .ld-ex2-option.is-wrong{background:rgba(227,107,107,.12);border-color:#e36b6b}
  .ld-ex2-keys{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin-top:10px}
  .ld-ex2-keys button{min-width:38px;height:38px;border:1px solid var(--border);border-radius:10px;background:var(--surface);color:var(--text);font:inherit;font-size:16px;cursor:pointer}
  .ld-ex2-keys button:hover{border-color:var(--accent)}
  .ld-ex2-actions{display:flex;gap:10px;align-items:center}
  .ld-ex2-link{border:0;background:transparent;color:var(--muted);font:inherit;font-size:13px;font-weight:600;cursor:pointer;padding:10px 6px}
  .ld-ex2-link:hover{color:var(--text)}
  .ld-ex2-wrong-list{margin:18px 0 0;padding:0;list-style:none;text-align:left;display:grid;gap:8px}
  .ld-ex2-wrong-list li{padding:11px 14px;border-radius:12px;background:var(--surface-secondary,rgba(128,128,128,.1));font-size:13px;line-height:1.5}
  .ld-ex2-wrong-list b{color:var(--text)}`;
  document.head.appendChild(style);

  /* ---------- SPRAWDZANIE ODPOWIEDZI ---------- */
  const APOS = /[’‘`´]/g;
  function enExpand(t) {
    return t.replace(/\bwon't\b/g, "will not").replace(/\bcan't\b/g, "cannot").replace(/\bshan't\b/g, "shall not")
      .replace(/n't\b/g, " not").replace(/'m\b/g, " am").replace(/'re\b/g, " are").replace(/'ve\b/g, " have")
      .replace(/'ll\b/g, " will").replace(/'d\b/g, " would").replace(/\bcan not\b/g, "cannot");
  }
  const strip = (s, lang) => {
    let t = String(s).toLowerCase().replace(APOS, "'");
    if (lang === "en") t = enExpand(t);
    return t.replace(/[¿¡?!.,;:"“”«»()…]/g, " ").replace(/\s+/g, " ").trim();
  };
  const fold = (t, de) => {
    t = t.replace(/ß/g, "ss").replace(/œ/g, "oe").replace(/æ/g, "ae").replace(/ñ/g, "\u0001");
    if (de) t = t.replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue");
    return t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\u0001/g, "ñ");
  };
  function judge(input, answers, lang) {
    const a = strip(input, lang);
    if (answers.some((x) => strip(x, lang) === a)) return "ok";
    const f1 = fold(a, false), f2 = fold(a, true);
    if (answers.some((x) => { const t = strip(x, lang); return fold(t, false) === f1 || fold(t, true) === f2; })) return "accents";
    return "no";
  }
  const splitAnswers = (t) => String(t).split(/\s*(?:\/|;|\|)\s*/).map((x) => x.trim()).filter(Boolean);

  /* ---------- SRS + ZAPIS WYNIKU ---------- */
  function srsUpdate(card, ok) {
    const now = new Date();
    card.srsLastReview = now.toISOString();
    card.srsReviews = (card.srsReviews || 0) + 1;
    if (ok) {
      card.srsInterval = card.srsInterval ? Math.min(card.srsInterval * 2, 30) : 1;
      const n = new Date(now); n.setDate(n.getDate() + card.srsInterval);
      card.srsNextReview = n.toISOString();
    } else {
      card.srsInterval = 0;
      card.srsNextReview = now.toISOString();
    }
  }
  function record(mode, cfg, results) {
    const total = results.length, score = results.filter((r) => r.ok).length;
    const percentage = total ? Math.round((score / total) * 100) : 0;
    if (cfg.source === "set") {
      const set = getSets().find((s) => String(s.id) === String(cfg.setId));
      if (set) {
        if (!Array.isArray(set.quizHistory)) set.quizHistory = [];
        if (!cfg.noRecord) set.quizHistory.push({ date: new Date().toISOString(), score, total, percentage, mode });
        results.forEach((r) => { if (r.item.card) srsUpdate(r.item.card, r.ok); });
        saveSets();
      }
    } else if (!cfg.noRecord) {
      const hist = read(HIST_KEY, []);
      hist.push({ d: todayKey(), mode, lang: cfg.lang, level: cfg.level, score, total });
      write(HIST_KEY, hist.slice(-300));
    }
    const log = read(LOG_KEY, {});
    log[todayKey()] = (Number(log[todayKey()]) || 0) + total;
    write(LOG_KEY, log);
    return { total, score, percentage };
  }

  /* ---------- BUDOWANIE PYTAŃ ---------- */
  function setLang(set) {
    const tools = (read(TOOLS_KEY, {}) || {})[set.id] || {};
    const lang = LANGS.find((l) => l.id === tools.lang) || LANGS[0];
    return { lang, foreign: tools.side === "back" ? "back" : "front" };
  }
  function buildItems(mode, cfg) {
    if (cfg.source === "bank") {
      const pool = (mode === "quiz" ? QUIZ : TRANS)[cfg.lang]?.[cfg.level] || [];
      const items = pool.map((p) => mode === "quiz"
        ? (() => {
            const opts = shuffle([p[1], ...p[2]]);
            return { prompt: p[0], options: opts, correct: opts.indexOf(p[1]), answer: p[1], explain: p[3] || "" };
          })()
        : { prompt: p[0], answers: p[1], answer: p[1][0], lang: cfg.lang, hint: "Przetłumacz na: " + (LANGS.find((l) => l.id === cfg.lang) || LANGS[0]).name.toLowerCase() });
      return shuffle(items).slice(0, cfg.count);
    }
    const set = getSets().find((s) => String(s.id) === String(cfg.setId));
    if (!set) return [];
    const { lang, foreign } = setLang(set);
    const native = foreign === "front" ? "back" : "front";
    const cards = (set.cards || []).filter((c) => c.front && c.back);
    const dirFor = () => cfg.direction === "mixed" ? (Math.random() < 0.5 ? "toNative" : "toForeign") : cfg.direction;
    const picked = shuffle(cards).slice(0, cfg.count);
    return picked.map((card) => {
      const dir = dirFor();
      const from = dir === "toForeign" ? native : foreign;
      const to = dir === "toForeign" ? foreign : native;
      const hint = dir === "toForeign" ? `Jak to powiedzieć: ${lang.name.toLowerCase()}?` : "Co to znaczy po polsku?";
      if (mode === "quiz") {
        const correctText = String(card[to]);
        const wrongs = shuffle([...new Set(cards.filter((c) => c !== card).map((c) => String(c[to])).filter((t) => t.toLowerCase() !== correctText.toLowerCase()))]).slice(0, 3);
        const opts = shuffle([correctText, ...wrongs]);
        return { prompt: String(card[from]), hint, options: opts, correct: opts.indexOf(correctText), answer: correctText, explain: "", card, keys: lang.keys };
      }
      const answers = splitAnswers(card[to]);
      return { prompt: String(card[from]), hint: dir === "toForeign" ? `Przetłumacz na: ${lang.name.toLowerCase()}` : "Przetłumacz na polski", answers, answer: answers.join(" / "), card, lang: dir === "toForeign" ? lang.id : "pl", keys: dir === "toForeign" ? lang.keys : [] };
    });
  }

  /* ---------- EKRAN WYBORU ---------- */
  function renderSetup(mode, prev) {
    const root = ws();
    if (!root) return;
    setKeys(null);
    const m = MODE[mode];
    const sets = getSets().filter((s) => (s.cards || []).filter((c) => c.front && c.back).length >= m.minCards);
    const state = Object.assign({ source: "bank", lang: "es", level: "A1", count: 10, setId: sets[0] ? sets[0].id : "", direction: mode === "translation" ? "toForeign" : "mixed" }, prev || {});

    root.innerHTML = `
    <div class="surface-card ld-exercise-setup ld-setup-modern">
      <div class="ld-setup-top">
        <span class="small-label">${m.label}</span>
        <h2>${m.setupTitle}</h2>
        <p>Wybierz, skąd mają pochodzić pytania.</p>
      </div>
      <div class="ld-ex2-tabs">
        <button type="button" data-ex2-src="bank">Gotowe pytania</button>
        <button type="button" data-ex2-src="set">Z moich zestawów</button>
      </div>

      <div id="ld-ex2-bank">
        <div class="ld-setup-section">
          <div class="ld-setup-section-heading"><h3>Wybierz język</h3><span>Język nauki</span></div>
          <div class="ld-language-options">
            ${LANGS.map((l) => {
              const ok = !!(mode === "quiz" ? QUIZ : TRANS)[l.id];
              return `<button type="button" class="ld-language-option" data-ex2-lang="${l.id}" ${ok ? "" : "disabled"}>
                <span class="ld-language-flag">${l.flag}</span><span class="ld-language-name">${l.name}</span>
                ${ok ? '<span class="ld-option-check">✓</span>' : '<span class="ld-ex2-soon">wkrótce</span>'}
              </button>`;
            }).join("")}
          </div>
        </div>
        <div class="ld-setup-section">
          <div class="ld-setup-section-heading"><h3>Wybierz poziom</h3><span>Poziom zaawansowania</span></div>
          <div class="ld-level-options">
            ${LEVELS.map(([id, name]) => `<button type="button" class="ld-level-option" data-ex2-level="${id}"><strong>${id}</strong><span>${name}</span></button>`).join("")}
          </div>
        </div>
      </div>

      <div id="ld-ex2-sets" hidden>
        ${sets.length ? `
        <div class="ld-ex2-field"><label for="ld-ex2-set">Zestaw</label>
          <select id="ld-ex2-set">${sets.map((s) => `<option value="${esc(s.id)}">${esc(s.name)} (${(s.cards || []).length})</option>`).join("")}</select></div>
        <div class="ld-ex2-field"><label for="ld-ex2-dir">Kierunek</label>
          <select id="ld-ex2-dir">
            <option value="toForeign">Polski → język obcy</option>
            <option value="toNative">Język obcy → polski</option>
            <option value="mixed">Mieszany</option>
          </select></div>
        <p class="ld-ex2-note">Wyniki zapisują się w statystykach zestawu, a odpowiedzi wpływają na powtórki fiszek.${mode === "translation" ? " Kilka poprawnych odpowiedzi możesz oddzielić znakiem „/”." : ""}</p>`
        : `<div class="ld-ex2-empty">Nie masz jeszcze zestawu z ${m.minCards === 1 ? "fiszką" : "co najmniej dwiema fiszkami"}.<br>
           <button type="button" class="secondary-button" id="ld-ex2-make">Utwórz zestaw</button></div>`}
      </div>

      <div class="ld-setup-section">
        <div class="ld-setup-section-heading"><h3>Liczba pytań</h3><span>Dłuższa sesja = lepszy trening</span></div>
        <div class="ld-ex2-chips">${[5, 10, 15, 20].map((n) => `<button type="button" data-ex2-count="${n}">${n}</button>`).join("")}<button type="button" data-ex2-count="999">Wszystkie</button></div>
      </div>

      <div class="ld-setup-summary"><div><span class="ld-summary-label">Twój trening</span><strong id="ld-ex2-sum"></strong></div></div>
      <button type="button" class="primary-button ld-setup-start" id="ld-ex2-start">Rozpocznij <span>→</span></button>
    </div>`;

    const $ = (sel) => root.querySelector(sel);
    function sync() {
      root.querySelectorAll("[data-ex2-src]").forEach((b) => b.classList.toggle("is-active", b.dataset.ex2Src === state.source));
      $("#ld-ex2-bank").hidden = state.source !== "bank";
      $("#ld-ex2-sets").hidden = state.source !== "set";
      root.querySelectorAll("[data-ex2-lang]").forEach((b) => b.classList.toggle("is-selected", b.dataset.ex2Lang === state.lang));
      root.querySelectorAll("[data-ex2-level]").forEach((b) => b.classList.toggle("is-selected", b.dataset.ex2Level === state.level));
      root.querySelectorAll("[data-ex2-count]").forEach((b) => b.classList.toggle("is-selected", Number(b.dataset.ex2Count) === state.count));
      const setSel = $("#ld-ex2-set"), dirSel = $("#ld-ex2-dir");
      if (setSel) setSel.value = state.setId;
      if (dirSel) dirSel.value = state.direction;
      const l = LANGS.find((x) => x.id === state.lang);
      const cnt = state.count >= 999 ? "wszystkie pytania" : `${state.count} pytań`;
      const set = sets.find((s) => String(s.id) === String(state.setId));
      $("#ld-ex2-sum").textContent = state.source === "bank" ? `${l.flag} ${l.name} · ${state.level} · ${cnt}` : `${set ? set.name : "—"} · ${cnt}`;
      $("#ld-ex2-start").disabled = state.source === "set" && !sets.length;
    }
    root.querySelectorAll("[data-ex2-src]").forEach((b) => b.addEventListener("click", () => { state.source = b.dataset.ex2Src; sync(); }));
    root.querySelectorAll("[data-ex2-lang]").forEach((b) => b.addEventListener("click", () => { if (!b.disabled) { state.lang = b.dataset.ex2Lang; sync(); } }));
    root.querySelectorAll("[data-ex2-level]").forEach((b) => b.addEventListener("click", () => { state.level = b.dataset.ex2Level; sync(); }));
    root.querySelectorAll("[data-ex2-count]").forEach((b) => b.addEventListener("click", () => { state.count = Number(b.dataset.ex2Count); sync(); }));
    $("#ld-ex2-set")?.addEventListener("change", (e) => { state.setId = e.target.value; sync(); });
    $("#ld-ex2-dir")?.addEventListener("change", (e) => { state.direction = e.target.value; sync(); });
    $("#ld-ex2-make")?.addEventListener("click", () => { if (typeof showPage === "function") showPage("sets"); });
    $("#ld-ex2-start").addEventListener("click", () => startSession(mode, Object.assign({}, state)));
    sync();
    root.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* ---------- SESJA ---------- */
  let keyHandler = null;
  function setKeys(fn) {
    if (keyHandler) document.removeEventListener("keydown", keyHandler);
    keyHandler = fn;
    if (fn) document.addEventListener("keydown", fn);
  }

  function startSession(mode, cfg, customItems) {
    const root = ws();
    const items = customItems || buildItems(mode, cfg);
    if (!items.length) {
      root.innerHTML = `<div class="surface-card ld-exercise-setup"><div class="ld-ex2-empty">Brak pytań dla tego wyboru.<br><button type="button" class="secondary-button" id="ld-ex2-back">Wróć</button></div></div>`;
      root.querySelector("#ld-ex2-back").addEventListener("click", () => renderSetup(mode, cfg));
      return;
    }
    const m = MODE[mode];
    const results = [];
    let current = 0, answered = false;
    const labelRight = cfg.source === "bank"
      ? `${cfg.lang.toUpperCase()} · ${cfg.level}`
      : esc((getSets().find((s) => String(s.id) === String(cfg.setId)) || {}).name || "Zestaw");

    function shell(item, inner, bottom) {
      const progress = Math.round((current / items.length) * 100);
      const score = results.filter((r) => r.ok).length;
      root.innerHTML = `
      <div class="ld-exercise-container">
        <div class="ld-exercise-topbar">
          <button class="ld-exercise-exit" id="ld-ex2-exit">← Wróć</button>
          <span class="ld-exercise-language">${labelRight}</span>
        </div>
        <div class="ld-exercise-card">
          <div class="ld-exercise-progress-info"><span>Twoje ćwiczenie</span><strong>${current + 1} z ${items.length}</strong></div>
          <div class="ld-exercise-progress-track"><div class="ld-exercise-progress-fill" style="width:${progress}%"></div></div>
          <div class="ld-exercise-content">
            <div class="ld-exercise-step-icon">${m.icon}</div>
            <span class="ld-exercise-eyebrow">${m.label}</span>
            ${inner}
          </div>
          <div class="ld-exercise-bottom">
            <div class="ld-exercise-score"><span>Poprawne odpowiedzi</span><strong id="ld-ex2-score">${score} / ${items.length}</strong></div>
            ${bottom}
          </div>
        </div>
      </div>`;
      root.querySelector("#ld-ex2-exit").addEventListener("click", () => renderSetup(mode, cfg));
    }
    const updateScore = () => { const el = root.querySelector("#ld-ex2-score"); if (el) el.textContent = `${results.filter((r) => r.ok).length} / ${items.length}`; };
    const advance = () => { current++; current < items.length ? render() : finish(); };

    function renderQuiz() {
      const item = items[current];
      answered = false;
      shell(item, `
        <h2>Wybierz poprawną odpowiedź</h2>
        ${item.hint ? `<p class="ld-ex2-hint">${esc(item.hint)}</p>` : ""}
        <div class="ld-exercise-sentence">${esc(item.prompt)}</div>
        <div class="ld-ex2-options">${item.options.map((o, i) => `<button type="button" class="ld-ex2-option" data-i="${i}"><span>${"ABCD"[i]}</span>${esc(o)}</button>`).join("")}</div>
        <div id="ld-ex2-feedback" class="ld-exercise-feedback" aria-live="polite"></div>
        <div id="ld-ex2-explain" class="ld-exercise-translation"></div>`,
        `<button class="primary-button" id="ld-ex2-next" hidden>${current === items.length - 1 ? "Zobacz wynik" : "Następne pytanie"} <span>→</span></button>`);
      const next = root.querySelector("#ld-ex2-next");
      const buttons = [...root.querySelectorAll(".ld-ex2-option")];
      function choose(i) {
        if (answered || !buttons[i]) return;
        answered = true;
        const ok = i === item.correct;
        results.push({ item, ok, given: item.options[i] });
        buttons.forEach((b, k) => { b.disabled = true; if (k === item.correct) b.classList.add("is-correct"); else if (k === i) b.classList.add("is-wrong"); });
        const fb = root.querySelector("#ld-ex2-feedback");
        fb.innerHTML = ok
          ? `<span class="ld-feedback-icon">✓</span><div><strong>Świetnie! Poprawna odpowiedź.</strong></div>`
          : `<span class="ld-feedback-icon">✕</span><div><strong>Nie tym razem!</strong><p class="ld-correct-answer">Poprawna odpowiedź: <b>${esc(item.answer)}</b></p></div>`;
        fb.className = "ld-exercise-feedback " + (ok ? "is-correct" : "is-wrong");
        if (item.explain) root.querySelector("#ld-ex2-explain").innerHTML = `<span>Wyjaśnienie</span><strong>${esc(item.explain)}</strong>`;
        updateScore();
        next.hidden = false; next.focus();
      }
      buttons.forEach((b, i) => b.addEventListener("click", () => choose(i)));
      next.addEventListener("click", advance);
      setKeys((e) => {
        if (e.target.matches("input,textarea,select")) return;
        const k = e.key.toLowerCase(), idx = "abcd".indexOf(k) >= 0 ? "abcd".indexOf(k) : ("1234".indexOf(k));
        if (!answered && idx >= 0 && idx < buttons.length) { e.preventDefault(); choose(idx); }
        else if (answered && (e.key === "Enter" || e.key === " ") && document.activeElement !== next) { e.preventDefault(); advance(); }
      });
    }

    function renderTrans() {
      const item = items[current];
      answered = false;
      const keys = (item.keys && item.keys.length) ? item.keys : (cfg.source === "bank" ? (LANGS.find((l) => l.id === cfg.lang) || {}).keys || [] : []);
      shell(item, `
        <h2>Przetłumacz</h2>
        <p class="ld-ex2-hint">${esc(item.hint || "")}</p>
        <div class="ld-exercise-sentence">${esc(item.prompt)}</div>
        <div class="ld-exercise-input-area"><input type="text" id="ld-ex2-input" placeholder="Wpisz tłumaczenie..." autocomplete="off" autocapitalize="off" spellcheck="false"></div>
        ${keys.length ? `<div class="ld-ex2-keys">${keys.map((k) => `<button type="button" data-k="${esc(k)}">${esc(k)}</button>`).join("")}</div>` : ""}
        <div id="ld-ex2-feedback" class="ld-exercise-feedback" aria-live="polite"></div>
        <div id="ld-ex2-explain" class="ld-exercise-translation"></div>`,
        `<div class="ld-ex2-actions"><button type="button" class="ld-ex2-link" id="ld-ex2-skip">Nie wiem</button><button class="primary-button" id="ld-ex2-check">Sprawdź odpowiedź <span>→</span></button></div>`);
      const input = root.querySelector("#ld-ex2-input"), check = root.querySelector("#ld-ex2-check"), skip = root.querySelector("#ld-ex2-skip");
      const fb = root.querySelector("#ld-ex2-feedback"), box = root.querySelector("#ld-ex2-explain");
      input.focus();
      root.querySelectorAll(".ld-ex2-keys button").forEach((b) => b.addEventListener("click", () => {
        const s = input.selectionStart ?? input.value.length, e = input.selectionEnd ?? s;
        input.value = input.value.slice(0, s) + b.dataset.k + input.value.slice(e);
        input.focus(); input.setSelectionRange(s + b.dataset.k.length, s + b.dataset.k.length);
      }));
      function reveal(ok, verdict, given) {
        answered = true;
        results.push({ item, ok, given });
        input.disabled = true; skip.hidden = true;
        if (ok) {
          fb.innerHTML = `<span class="ld-feedback-icon">✓</span><div><strong>${verdict === "accents" ? "Dobrze! Uwaga na akcenty." : "Świetnie! Poprawna odpowiedź."}</strong>${verdict === "accents" ? `<p class="ld-correct-answer">Zapis z akcentami: <b>${esc(item.answers[0])}</b></p>` : ""}</div>`;
          fb.className = "ld-exercise-feedback is-correct";
        } else {
          fb.innerHTML = `<span class="ld-feedback-icon">✕</span><div><strong>${given ? "Nie tym razem!" : "Nic nie szkodzi!"}</strong><p class="ld-correct-answer">Poprawna odpowiedź: <b>${esc(item.answer)}</b></p></div>`;
          fb.className = "ld-exercise-feedback is-wrong";
        }
        if (item.answers.length > 1 && ok === false) box.innerHTML = `<span>Inne poprawne wersje</span><strong>${esc(item.answers.slice(1).join(" · "))}</strong>`;
        updateScore();
        check.innerHTML = `${current === items.length - 1 ? "Zobacz wynik" : "Następne pytanie"} <span>→</span>`;
        check.focus();
      }
      function doCheck() {
        if (answered) return advance();
        const val = input.value.trim();
        if (!val) { fb.textContent = "Najpierw wpisz odpowiedź."; fb.className = "ld-exercise-feedback is-warning"; return; }
        const v = judge(val, item.answers, item.lang);
        reveal(v !== "no", v, val);
      }
      check.addEventListener("click", doCheck);
      skip.addEventListener("click", () => { if (!answered) reveal(false, "no", ""); });
      input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); doCheck(); } });
      setKeys((e) => { if (answered && e.key === "Enter" && document.activeElement !== check) { e.preventDefault(); advance(); } });
    }

    function render() { mode === "quiz" ? renderQuiz() : renderTrans(); }

    function finish() {
      setKeys(null);
      const { total, score, percentage } = record(mode, cfg, results);
      const wrongs = results.filter((r) => !r.ok);
      let zone = "zone-green", icon = "🏆", title = "Gratulacje! Świetna robota!", msg = "Wszystko idzie znakomicie. Tak trzymaj!";
      if (percentage <= 40) { zone = "zone-red"; icon = "💪"; title = "Nie poddawaj się!"; msg = "Poćwicz jeszcze trochę — za każdym razem będzie coraz lepiej!"; }
      else if (percentage < 70) { zone = "zone-orange"; icon = "✨"; title = "Całkiem nieźle!"; msg = "Jesteś w połowie drogi. Jeszcze trochę powtórek i dasz radę!"; }
      else if (percentage === 100) { title = "Perfekcyjnie! 100%!"; msg = "Wszystkie odpowiedzi są poprawne. Mistrzostwo!"; }
      root.innerHTML = `
      <div class="ld-summary-wrapper"><div class="ld-summary-card ${zone}">
        <div class="ld-summary-trophy">${icon}</div>
        <span class="ld-summary-eyebrow">ĆWICZENIE ZAKOŃCZONE</span>
        <h2 class="ld-summary-title">${title}</h2>
        <p class="ld-summary-message">${msg}</p>
        <div class="ld-summary-tiles">
          <div class="ld-summary-tile"><strong>${total}</strong><span>Przerobione</span></div>
          <div class="ld-summary-tile"><strong>${score}</strong><span>Poprawne</span></div>
          <div class="ld-summary-tile"><strong>${total - score}</strong><span>Błędne</span></div>
        </div>
        <div class="ld-summary-progress-box">
          <div class="ld-summary-progress-header"><span>Twój wynik</span><span class="ld-summary-percent">${percentage}%</span></div>
          <div class="ld-summary-progress-track"><div class="ld-summary-progress-fill" style="width:${percentage}%"></div></div>
        </div>
        ${wrongs.length ? `<ul class="ld-ex2-wrong-list">${wrongs.map((r) => `<li>${esc(r.item.prompt)} → <b>${esc(r.item.answer)}</b>${r.given ? ` <span style="color:var(--muted)">(Twoja: ${esc(r.given)})</span>` : ""}</li>`).join("")}</ul>` : ""}
        <div class="ld-summary-buttons">
          <button class="ld-summary-btn ld-summary-btn-primary" id="ld-ex2-again">Spróbuj ponownie</button>
          ${wrongs.length ? `<button class="ld-summary-btn ld-summary-btn-secondary" id="ld-ex2-fix">Powtórz błędne (${wrongs.length})</button>` : ""}
          <button class="ld-summary-btn ld-summary-btn-secondary" id="ld-ex2-menu">Wróć do wyboru →</button>
        </div>
      </div></div>`;
      if (percentage >= 70) confetti();
      root.querySelector("#ld-ex2-again").addEventListener("click", () => startSession(mode, cfg));
      root.querySelector("#ld-ex2-fix")?.addEventListener("click", () => {
        const again = wrongs.map((r) => {
          const it = Object.assign({}, r.item);
          if (mode === "quiz") { const opts = shuffle(it.options); it.correct = opts.indexOf(it.options[it.correct]); it.options = opts; }
          return it;
        });
        startSession(mode, Object.assign({}, cfg, { noRecord: true }), shuffle(again));
      });
      root.querySelector("#ld-ex2-menu").addEventListener("click", () => renderSetup(mode, cfg));
      root.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    render();
    root.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function confetti() {
    const colors = ["#22c55e", "#4ade80", "#facc15", "#60a5fa", "#a78bfa", "#fb923c"];
    const box = document.createElement("div");
    box.className = "ld-confetti-container";
    document.body.appendChild(box);
    for (let i = 0; i < 60; i++) {
      const p = document.createElement("span");
      p.className = "ld-confetti-piece";
      p.style.left = Math.random() * 100 + "vw";
      p.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
      p.style.animationDuration = 2.2 + Math.random() * 1.8 + "s";
      p.style.animationDelay = Math.random() * 0.4 + "s";
      box.appendChild(p);
    }
    setTimeout(() => box.remove(), 4500);
  }

  /* ---------- UZUPEŁNIANIE LUK: angielski, włoski, niemiecki, francuski ---------- */
  const origGapsStart = typeof window.ldExerciseStart === "function" ? window.ldExerciseStart : null;
  function gapsBack() { if (typeof window.ldExerciseRenderSetup === "function") window.ldExerciseRenderSetup(); }

  function runGaps(language, level) {
    const root = ws();
    if (!root) return;
    setKeys(null);
    const pool = (GAPS[language] || {})[level];
    if (!pool || !pool.length) {
      root.innerHTML = `<div class="surface-card ld-exercise-setup"><h2>Ten poziom jest jeszcze w przygotowaniu.</h2><p>Wkrótce dodamy kolejne zadania.</p><button class="secondary-button" id="ld-gaps-back">Wróć</button></div>`;
      root.querySelector("#ld-gaps-back").addEventListener("click", gapsBack);
      return;
    }
    const questions = shuffle(pool).slice(0, 10);
    let current = 0, score = 0, answered = false;

    function renderQuestion() {
      const q = questions[current];
      const [sentence, hint, answerStr, translation] = q;
      const answers = answerStr.split("|");
      answered = false;
      const progress = Math.round((current / questions.length) * 100);
      root.innerHTML = `
      <div class="ld-exercise-container">
        <div class="ld-exercise-topbar">
          <button class="ld-exercise-exit" id="ld-gaps-exit">← Wróć</button>
          <span class="ld-exercise-language">${language.toUpperCase()} · ${level}</span>
        </div>
        <div class="ld-exercise-card">
          <div class="ld-exercise-progress-info"><span>Twoje ćwiczenie</span><strong>${current + 1} z ${questions.length}</strong></div>
          <div class="ld-exercise-progress-track"><div class="ld-exercise-progress-fill" style="width:${progress}%"></div></div>
          <div class="ld-exercise-content">
            <div class="ld-exercise-step-icon">✎</div>
            <span class="ld-exercise-eyebrow">UZUPEŁNIANIE LUK</span>
            <h2>Uzupełnij zdanie</h2>
            <p class="ld-exercise-instruction">Wpisz brakującą formę lub słowo.</p>
            <div class="ld-exercise-sentence">${esc(sentence).replace("___", '<span class="ld-exercise-blank">_____</span>')}</div>
            ${hint ? `<div class="ld-exercise-verb">Podpowiedź: <strong>${esc(hint)}</strong></div>` : ""}
            <div class="ld-exercise-input-area"><input type="text" id="ld-gaps-answer" placeholder="Wpisz swoją odpowiedź..." autocomplete="off" autocapitalize="off" spellcheck="false"></div>
            <div id="ld-gaps-feedback" class="ld-exercise-feedback" aria-live="polite"></div>
            <div id="ld-gaps-translation" class="ld-exercise-translation"></div>
          </div>
          <div class="ld-exercise-bottom">
            <div class="ld-exercise-score"><span>Poprawne odpowiedzi</span><strong id="ld-gaps-score">${score} / ${questions.length}</strong></div>
            <button class="primary-button" id="ld-gaps-check">Sprawdź odpowiedź <span>→</span></button>
          </div>
        </div>
      </div>`;
      const input = root.querySelector("#ld-gaps-answer"), check = root.querySelector("#ld-gaps-check");
      const fb = root.querySelector("#ld-gaps-feedback"), tr = root.querySelector("#ld-gaps-translation");
      root.querySelector("#ld-gaps-exit").addEventListener("click", gapsBack);
      input.focus();

      function doCheck() {
        if (answered) {
          current++;
          return current < questions.length ? renderQuestion() : summary();
        }
        const val = input.value.trim();
        if (!val) { fb.textContent = "Najpierw wpisz odpowiedź."; fb.className = "ld-exercise-feedback is-warning"; return; }
        answered = true;
        input.disabled = true;
        const v = judge(val, answers, language);
        if (v !== "no") {
          score++;
          fb.innerHTML = `<span class="ld-feedback-icon">✓</span><div><strong>Świetnie! Poprawna odpowiedź.</strong>${v === "accents" ? `<p class="ld-correct-answer">Pełny zapis: <b>${esc(answers[0])}</b></p>` : "<p>Tak trzymaj!</p>"}</div>`;
          fb.className = "ld-exercise-feedback is-correct";
        } else {
          fb.innerHTML = `<span class="ld-feedback-icon">✕</span><div><strong>Nie tym razem!</strong><p class="ld-correct-answer">Poprawna odpowiedź: <b>${esc(answers.join(" / "))}</b></p></div>`;
          fb.className = "ld-exercise-feedback is-wrong";
        }
        tr.innerHTML = `<span>Znaczenie zdania</span><strong>${esc(translation)}</strong>`;
        check.innerHTML = current === questions.length - 1 ? `Zobacz wynik <span>→</span>` : `Następne pytanie <span>→</span>`;
        root.querySelector("#ld-gaps-score").textContent = `${score} / ${questions.length}`;
      }
      check.addEventListener("click", doCheck);
      input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); doCheck(); } });
    }

    function summary() {
      const total = questions.length, wrong = total - score, pct = Math.round((score / total) * 100);
      let zone = "zone-green", icon = "🏆", title = "Gratulacje! Świetna robota!", msg = "Wszystko idzie znakomicie. Tak trzymaj!";
      if (pct <= 40) { zone = "zone-red"; icon = "💪"; title = "Nie poddawaj się!"; msg = "Poćwicz jeszcze trochę — za każdym razem będzie coraz lepiej!"; }
      else if (pct < 70) { zone = "zone-orange"; icon = "✨"; title = "Całkiem nieźle!"; msg = "Jesteś w połowie drogi. Jeszcze trochę powtórek i dasz radę!"; }
      else if (pct === 100) { title = "Perfekcyjnie! 100%!"; msg = "Wszystkie odpowiedzi są poprawne. Mistrzostwo!"; }
      root.innerHTML = `
      <div class="ld-summary-wrapper"><div class="ld-summary-card ${zone}">
        <div class="ld-summary-trophy">${icon}</div>
        <span class="ld-summary-eyebrow">ĆWICZENIE ZAKOŃCZONE</span>
        <h2 class="ld-summary-title">${title}</h2>
        <p class="ld-summary-message">${msg}</p>
        <div class="ld-summary-tiles">
          <div class="ld-summary-tile"><strong>${total}</strong><span>Przerobione</span></div>
          <div class="ld-summary-tile"><strong>${score}</strong><span>Poprawne</span></div>
          <div class="ld-summary-tile"><strong>${wrong}</strong><span>Błędne</span></div>
        </div>
        <div class="ld-summary-progress-box">
          <div class="ld-summary-progress-header"><span>Twój wynik</span><span class="ld-summary-percent">${pct}%</span></div>
          <div class="ld-summary-progress-track"><div class="ld-summary-progress-fill" style="width:${pct}%"></div></div>
        </div>
        <div class="ld-summary-buttons">
          <button class="ld-summary-btn ld-summary-btn-primary" id="ld-gaps-repeat">Spróbuj ponownie</button>
          <button class="ld-summary-btn ld-summary-btn-secondary" id="ld-gaps-menu">Wróć do wyboru →</button>
        </div>
      </div></div>`;
      if (pct >= 70) confetti();
      root.querySelector("#ld-gaps-repeat").addEventListener("click", () => window.ldExerciseStart(language, level));
      root.querySelector("#ld-gaps-menu").addEventListener("click", gapsBack);
    }
    renderQuestion();
  }

  window.ldExerciseStart = function (language, level) {
    if (GAPS[language]) return runGaps(language, level);
    return origGapsStart ? origGapsStart.apply(this, arguments) : undefined;
  };

  /* ---------- PODPIĘCIE KART ---------- */
  document.querySelectorAll('[data-exercise="quiz"],[data-exercise="translation"]').forEach((card) => {
    card.setAttribute("role", "button");
    card.tabIndex = 0;
    const open = () => renderSetup(card.dataset.exercise);
    card.addEventListener("click", open);
    card.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
  });
})();
