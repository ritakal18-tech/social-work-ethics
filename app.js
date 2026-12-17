"use strict";

const main = document.querySelector("#main");
const attempts = new Map();
const tabs = { learn: "הסברים", examples: "דוגמאות פתורות", practice: "תרגול" };
const analysisLabels = ["מה ידוע", "הערכים שמתנגשים", "דרכי פעולה אפשריות", "מה מכריע את הבחירה"];
const baseTitle = "אתיקה בהתערבות בעבודה סוציאלית";

function element(tag, text, properties = {}) {
  const node = document.createElement(tag);
  if (text !== null) node.textContent = text;
  return Object.assign(node, properties);
}

function add(parent, tag, text, properties) {
  const node = element(tag, text, properties);
  parent.append(node);
  return node;
}

function link(parent, text, href, className) {
  return add(parent, "a", text, { href, className: className || "" });
}

function heading(parent, tag, text) {
  return add(parent, tag, text);
}

function list(parent, items, ordered = false) {
  const result = add(parent, ordered ? "ol" : "ul", null);
  for (const item of items) add(result, "li", item);
  return result;
}

function region(parent, className, tag = "section") {
  return add(parent, tag, null, { className });
}

function lessonHref(lesson, tab = "learn") {
  return `#unit/${lesson.id}${tab === "learn" ? "" : "/" + tab}`;
}

function searchText(text) {
  return text.normalize("NFD").replace(/\p{M}/gu, "").replace(/[־–—-]/gu, " ").toLocaleLowerCase("he");
}

function home() {
  const hero = region(main, "hero");
  add(hero, "p", "מדריך לימוד ותרגול", { className: "eyebrow" });
  heading(hero, "h1", baseTitle);
  add(hero, "p", "תיאוריות מוסר, דילמות מהשטח ושאלות תרגול עם הסברים. בחרו יחידה וחזרו אליה בקצב שלכם.");
  link(hero, "התחלה במבוא ←", lessonHref(lessons[0]), "button bright");

  const catalogHeading = region(main, "catalog-heading", "div");
  const catalogTitle = add(catalogHeading, "div", null);
  heading(catalogTitle, "h2", "יחידות הלימוד");
  const count = add(catalogTitle, "p", `${lessons.length} יחידות לפי סדר השיעורים`);
  count.setAttribute("role", "status");
  const search = add(catalogHeading, "label", null, { className: "search" });
  add(search, "span", "חיפוש נושא");
  const input = add(search, "input", null, { type: "search", placeholder: "למשל חיסיון או קאנט", autocomplete: "off" });
  const catalog = region(main, "catalog", "div");
  const empty = add(main, "p", "לא נמצאו יחידות לחיפוש הזה. אפשר לנסות מילת חיפוש אחרת.", { hidden: true });

  const cards = lessons.map((lesson) => {
    const card = link(catalog, null, lessonHref(lesson), "unit-card");
    add(card, "span", lesson.week, { className: "eyebrow" });
    heading(card, "h3", lesson.title);
    add(card, "p", lesson.summary);
    const action = add(card, "span", "ליחידה ←", { className: "card-link" });
    action.setAttribute("aria-hidden", "true");
    const guide = typeof readingGuides === "undefined" ? undefined : readingGuides[lesson.id];
    const topics = [...lesson.sections, ...(lesson.depth || []), ...(guide?.sections || [])];
    const keywords = searchText([lesson.title, lesson.summary, ...topics.flat()].join(" "));
    return { card, keywords };
  });

  input.addEventListener("input", () => {
    const terms = searchText(input.value.trim()).split(/\s+/u).filter(Boolean);
    let matches = 0;
    for (const { card, keywords } of cards) {
      card.hidden = !terms.every((term) => keywords.includes(term));
      if (!card.hidden) matches++;
    }
    count.textContent = terms.length ? `${matches} יחידות נמצאו` : `${lessons.length} יחידות לפי סדר השיעורים`;
    empty.hidden = matches > 0;
  });
}

function courseNav(parent, current) {
  const navigation = region(parent, "course-nav", "nav");
  navigation.setAttribute("aria-label", "יחידות הקורס");
  const disclosure = add(navigation, "details", null, { open: !matchMedia("(max-width: 610px)").matches });
  add(disclosure, "summary", "כל יחידות הקורס");
  const units = add(disclosure, "ol", null);
  for (const lesson of lessons) {
    const item = add(units, "li", null);
    const target = link(item, lesson.title, lessonHref(lesson));
    if (lesson === current) target.setAttribute("aria-current", "page");
  }
}

function sourceList(parent, ids) {
  if (ids.length === 0) return;
  const sources = add(parent, "details", null, { className: "source-list" });
  add(sources, "summary", "מקורות להרחבה");
  const items = add(sources, "ul", null);
  for (const id of ids) {
    const [title, href] = publicSources[id];
    link(add(items, "li", null), title, href);
  }
}

function lessonPage(lesson, tab) {
  const workspace = region(main, "workspace", "div");
  courseNav(workspace, lesson);
  const article = add(workspace, "article", null);
  const header = region(article, "unit-head", "header");
  add(header, "p", lesson.week, { className: "eyebrow" });
  heading(header, "h1", lesson.title);
  add(header, "p", lesson.summary);

  const navigation = region(article, "unit-tabs", "nav");
  navigation.setAttribute("aria-label", "חלקי היחידה");
  for (const [id, title] of Object.entries(tabs)) {
    const target = link(navigation, title, lessonHref(lesson, id));
    if (id === tab) target.setAttribute("aria-current", "page");
  }

  if (tab === "examples") examplesPage(article, lesson);
  else if (tab === "practice") practicePage(article, lesson);
  else readingPage(article, lesson);

  const next = region(article, "next", "nav");
  next.setAttribute("aria-label", "המשך הלימוד");
  const following = lessons[lessons.indexOf(lesson) + 1];
  if (tab === "learn") link(next, "לדוגמאות הפתורות ←", lessonHref(lesson, "examples"), "button");
  if (tab === "examples") link(next, "לתרגול ←", lessonHref(lesson, "practice"), "button");
  if (tab === "practice" && following) link(next, "ליחידה הבאה ←", lessonHref(following), "button");
  link(next, "לכל היחידות", "#home", "button secondary");
}

function readingPage(article, lesson) {
  const reading = region(article, "reading", "div");
  const goals = region(reading, "goals");
  heading(goals, "h2", "מטרות הלמידה");
  list(goals, lesson.goals);

  const contents = add(reading, "details", null, { className: "reading-contents" });
  add(contents, "summary", "תוכן היחידה");
  const topics = add(contents, "ul", null);

  function addTopic(target, title) {
    target.tabIndex = -1;
    const jump = add(add(topics, "li", null), "button", title, { type: "button" });
    jump.addEventListener("click", () => {
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: "start" });
    });
  }

  function explain(sections) {
    for (const [title, ...paragraphs] of sections) {
      addTopic(heading(reading, "h3", title), title);
      for (const paragraph of paragraphs) add(reading, "p", paragraph);
    }
  }

  heading(reading, "h2", "הסבר מפורט");
  explain(lesson.sections);
  if (lesson.depth?.length) {
    heading(reading, "h2", "העמקה ויישום");
    explain(lesson.depth);
  }

  const guide = typeof readingGuides === "undefined" ? undefined : readingGuides[lesson.id];
  if (guide) {
    const guideTitle = "מדריך לקריאת החובה";
    addTopic(heading(reading, "h2", guideTitle), guideTitle);
    add(reading, "p", guide.assignment);
    if (guide.coverage) add(reading, "p", guide.coverage, { className: "panel-intro" });
    explain(guide.sections);
    sourceList(reading, [...new Set([...guide.sources, ...lesson.sources])]);
  } else {
    sourceList(reading, lesson.sources);
  }

  const insight = region(reading, "insight", "aside");
  add(insight, "p", lesson.insight);
}

function examplesPage(article, lesson) {
  add(article, "h2", "דוגמאות פתורות", { className: "panel-title" });
  for (const [title, facts, ...analysis] of lesson.examples) {
    const box = region(article, "box");
    heading(box, "h3", title);
    add(box, "p", facts);
    const details = add(box, "details", null, { open: true });
    add(details, "summary", "ניתוח המקרה");
    const description = region(details, "analysis", "dl");
    analysis.forEach((paragraph, index) => {
      add(description, "dt", analysisLabels[index + 1]);
      add(description, "dd", paragraph);
    });
  }
}

function questionView(parent, question, state, number) {
  const [prompt, correctIndex, options] = question;
  const form = region(parent, "question", "form");
  const fieldset = add(form, "fieldset", null);
  add(fieldset, "legend", `${number}. ${prompt}`);
  for (const [index, [choice]] of options.entries()) {
    const label = add(fieldset, "label", null, { className: "option" });
    const input = add(label, "input", null, { type: "radio", name: "answer", value: String(index), required: true, checked: index === state.selected });
    input.addEventListener("change", () => { state.selected = index; });
    add(label, "span", choice);
  }
  add(form, "button", "בדיקת התשובה", { type: "submit", className: "button" });
  const announce = add(form, "p", "", { className: "sr-only" });
  announce.setAttribute("role", "status");
  const feedback = add(form, "div", null, { className: "feedback", hidden: true });

  function showFeedback(shouldAnnounce) {
    const correct = state.submitted === correctIndex;
    const message = correct ? "תשובה נכונה." : `התשובה הנכונה היא ״${options[correctIndex][0]}״.`;
    if (shouldAnnounce) announce.textContent = message;
    feedback.replaceChildren();
    feedback.classList.toggle("incorrect", !correct);
    feedback.hidden = false;
    add(add(feedback, "p", null), "strong", message);
    const explanations = add(feedback, "ul", null);
    for (const [index, [choice, reason]] of options.entries()) {
      const item = add(explanations, "li", null);
      add(item, "strong", index === correctIndex ? `תשובה נכונה – ${choice}` : choice);
      item.append(document.createTextNode(` — ${reason}`));
    }
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const selected = new FormData(form).get("answer");
    if (selected === null) return;
    state.selected = Number(selected);
    state.submitted = state.selected;
    showFeedback(true);
  });
  if (state.submitted !== undefined) showFeedback(false);
}

function dilemmaView(parent, dilemma, state, id) {
  const [title, prompt, model] = dilemma;
  const box = region(parent, "dilemma");
  heading(box, "h3", title);
  add(box, "p", prompt);
  add(box, "label", "התשובה שלי", { htmlFor: `${id}-draft` });
  const draft = add(box, "textarea", null, { id: `${id}-draft`, value: state.draft || "", autocomplete: "off" });
  draft.addEventListener("input", () => { state.draft = draft.value; });

  const toggle = add(box, "button", "", { type: "button", className: "button secondary" });
  toggle.setAttribute("aria-controls", `${id}-model`);
  const explanation = add(box, "div", null, { id: `${id}-model`, className: "feedback" });
  heading(explanation, "h4", "ניתוח לדוגמה");
  for (const paragraph of model) add(explanation, "p", paragraph);

  function showModel() {
    const revealed = Boolean(state.revealed);
    toggle.textContent = revealed ? "הסתרת הניתוח לדוגמה" : "חשיפת ניתוח לדוגמה";
    toggle.setAttribute("aria-expanded", String(revealed));
    explanation.hidden = !revealed;
  }

  toggle.addEventListener("click", () => {
    state.revealed = !state.revealed;
    showModel();
  });
  showModel();
}

function practicePage(article, lesson) {
  const { questions, dilemmas } = practice[lesson.id];
  if (!attempts.has(lesson.id)) {
    attempts.set(lesson.id, { questions: questions.map(() => ({})), dilemmas: dilemmas.map(() => ({})) });
  }
  const state = attempts.get(lesson.id);
  add(article, "h2", "שאלות בחירה", { className: "panel-title" });
  add(article, "p", "בחרו תשובה והגישו אותה כדי לראות הסבר לכל האפשרויות.", { className: "panel-intro" });
  questions.forEach((question, index) => questionView(article, question, state.questions[index], index + 1));
  add(article, "h2", "דילמות פתוחות", { className: "panel-title" });
  add(article, "p", "נסחו תשובה משלכם, ואז השוו אותה לניתוח לדוגמה. הטיוטה נמחקת כשהעמוד נטען מחדש.", { className: "panel-intro" });
  dilemmas.forEach((dilemma, index) => dilemmaView(article, dilemma, state.dilemmas[index], `${lesson.id}-dilemma-${index}`));
}

function aboutPage() {
  const about = region(main, "about", "article");
  heading(about, "h1", "מקורות ותכולת הגרסה");
  add(about, "p", "מדריך הלימוד מבוסס על סדר השיעורים בסילבוס ״אתיקה בהתערבות בעבודה סוציאלית״, המצגות וחומרי הקורס. גרסה זו כוללת הרחבות על סמך סיכום שיעורים עד הדיון בסודיות וחיסיון בדצמבר 2026. ההרחבות משולבות לפי נושא, והדוגמאות והשאלות עוסקות במקרים בדויים.");
  heading(about, "h2", "איך היחידות קשורות לחומר הקורס");
  list(about, [
    "שיעורים 1–5 מבוססים על מצגות המבוא, תיאוריות המוסר והסגולה הטובה ואתיקת הדאגה. הסילבוס מפנה גם לפרקי קריאה מספרו של ג׳יימס רייצ׳לס.",
    "שיעורים 6–9 מבוססים על המאמר של מיגר ופרטון, קוד האתיקה, מצגת אוניברסליזם ורלטיביזם ומסגרת הצפייה בתחקיר ׳המערכת׳.",
    "שיעורים 10–12 מבוססים על המצגות על חיסיון וסודיות, דילמות בין־תרבותיות והגדרה עצמית ופטרנליזם. בסילבוס נרשמו גם פרקי קריאה מספרו של פרדריק רימר.",
    "שיעור 13 מופיע בסילבוס. בעמוד הקורס שנבדק לא הופיע עבורו קובץ נפרד, ולכן היחידה מסתמכת על נושאי הסילבוס ומקורות מקצועיים ציבוריים.",
    "מדריכי הקריאה מציינים את הפרקים והעמודים שנקבעו בסילבוס ומפנים למקורות זמינים. העמודים המלאים של רייצ׳לס ורימר טרם נבדקו מול מהדורות הקורס.",
    "יחידת התחקיר כוללת שאלות לצפייה ולדיון ודוגמאות בדויות."
  ]);
  add(about, "p", "המדריך משמש ללימוד וניתוח דילמות. בהחלטה מקצועית בפועל יש לבדוק את הדין, נהלי השירות והנסיבות הרלוונטיים למקרה.");
  heading(about, "h2", "מקורות ציבוריים");
  const sources = add(about, "ul", null);
  for (const [title, href] of Object.values(publicSources)) link(add(sources, "li", null), title, href);
}

function render(moveFocus = false) {
  const [page = "", slug, activeTab] = location.hash.slice(1).split("/");
  if (page === "main") return;
  const lesson = page === "unit" ? lessons.find(({ id }) => id === slug) : undefined;
  const tab = Object.hasOwn(tabs, activeTab) ? activeTab : "learn";
  main.replaceChildren();

  if (lesson) lessonPage(lesson, tab);
  else if (page === "about") aboutPage();
  else if (!page || page === "home") home();
  else {
    const error = region(main, "about");
    heading(error, "h1", "העמוד לא נמצא");
    link(error, "חזרה ליחידות הלימוד ←", "#home", "button");
  }

  document.title = lesson ? `${lesson.title} | ${baseTitle}` : baseTitle;
  if (moveFocus) {
    const title = main.querySelector("h1");
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
}

document.querySelector(".skip-link").addEventListener("click", (event) => {
  event.preventDefault();
  main.focus();
});
window.addEventListener("hashchange", () => render(true));
render();
