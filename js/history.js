// Persistent, evidence-linked civilisational chronicle.
// One real hour away (or one simulated hour in play) advances roughly one year.
// This is a bounded society-level history layer, not background execution.
const YEAR_SECONDS = 3600;
const MAX_YEARS_PER_ADVANCE = 5000;

export function ensureCivilisationHistory(w) {
  w.history ||= {};
  const h = w.history;
  h.year = Number.isFinite(h.year) ? Math.max(0, h.year) : 0;
  h.yearRemainder = Number.isFinite(h.yearRemainder) ? Math.max(0, h.yearRemainder) : 0;
  h.events = Array.isArray(h.events) ? h.events : [];
  h.institutions = Array.isArray(h.institutions) ? h.institutions : [];
  h.seen = h.seen && typeof h.seen === "object" ? h.seen : { inventions: [], discoveries: [], settlements: [], traditions: [], words: [] };
  for (const key of ["inventions","discoveries","settlements","traditions","words"]) h.seen[key] ||= [];
  h.era ||= "The First Clearing";
  h.lastCensusYear = Number.isFinite(h.lastCensusYear) ? h.lastCensusYear : -1;
  if (!h.events.length) addEvent(w, "founding", "The First Clearing", "The first recorded chapter of the Thronglet civilisation begins.", 0);
  return h;
}

function addEvent(w, category, title, detail, year) {
  const h = w.history;
  const key = category + "|" + title + "|" + year;
  if (h.events.some(e => e.key === key)) return;
  h.events.push({ key, year, category, title, detail });
  if (h.events.length > 600) h.events.splice(0, h.events.length - 600);
}

function addInstitution(h, id, name, foundedYear, reason) {
  if (h.institutions.some(x => x.id === id)) return;
  h.institutions.push({ id, name, foundedYear, reason });
  addEvent({ history: h }, "institution", name + " established", reason, foundedYear);
}

function currentEra(w) {
  const installed = new Set(w.technology?.installed || []);
  const inventions = w.inventions?.library || [];
  const knowledge = Object.keys(w.science?.library || {}).length;
  if (installed.has("orbital-probe") || inventions.some(x => (x.era || 0) >= 7)) return "The Age of Exploration";
  if (installed.has("research-computer") || installed.has("advanced-battery")) return "The Scientific and Energy Age";
  if (installed.has("printing-press") || installed.has("windmill") || installed.has("kiln")) return "The Age of Industry";
  if (installed.has("seed-farm") || knowledge >= 12) return "The Agricultural and Learning Age";
  return "The First Clearing";
}

function observeDevelopments(w, year) {
  const h = w.history;
  const inventions = w.inventions?.library || [];
  for (const item of inventions) {
    const id = item.id || item.name;
    if (id && !h.seen.inventions.includes(id)) {
      h.seen.inventions.push(id);
      addEvent(w, "invention", item.name || "A new invention", (item.benefit || "A new design entered the shared invention library.") + (item.inventedBy ? " Invented by " + item.inventedBy + "." : ""), year);
    }
  }
  const discoveries = w.science?.discoveries || [];
  for (const item of discoveries) {
    const id = item.id || item.title;
    if (id && !h.seen.discoveries.includes(id)) {
      h.seen.discoveries.push(id);
      addEvent(w, "science", item.title || "A scientific discovery", "The colony recorded a discovery in " + (item.topic || "research") + ".", year);
    }
  }
  for (const settlement of w.settlements || []) {
    const id = String(settlement.id);
    if (!h.seen.settlements.includes(id)) {
      h.seen.settlements.push(id);
      addEvent(w, "settlement", "The settlement of " + (settlement.name || "a new home"), "A distinct settlement entered the civilisation's recorded geography.", year);
    }
  }
  for (const [cultureId, culture] of Object.entries(w.cultures || {})) {
    for (const tradition of culture.traditions || []) {
      const id = cultureId + ":" + tradition;
      if (!h.seen.traditions.includes(id)) {
        h.seen.traditions.push(id);
        addEvent(w, "culture", "A tradition takes root: " + tradition, (culture.name || "A local culture") + " adopted a shared tradition.", year);
      }
    }
  }
  for (const [meaning, word] of Object.entries(w.language || {})) {
    const id = meaning + ":" + word.word;
    if (!h.seen.words.includes(id)) {
      h.seen.words.push(id);
      addEvent(w, "language", "A word enters the common tongue", "The word “" + word.word + "” became associated with " + meaning + ".", year);
    }
  }
  const era = currentEra(w);
  if (era !== h.era) {
    h.era = era;
    addEvent(w, "era", era, "The civilisation's recorded technologies and shared knowledge now support a new historical era.", year);
  }
  const sharedLessons = w.science?.sharedLessons || 0;
  if (sharedLessons >= 10) addInstitution(h, "academy", "The Shared Academy", year, "A growing body of shared lessons created the foundations for a lasting centre of learning.");
  if ((w.settlements || []).length >= 2) addInstitution(h, "council", "The Settlement Council", year, "More than one settlement now exists, creating a recorded need for cooperation between communities.");
  if (inventions.length >= 3) addInstitution(h, "guild", "The Inventors' Guild", year, "Repeated successful inventions established a lasting tradition of collaborative design.");
  if (year >= 20) addInstitution(h, "archive", "The Historical Archive", year, "The civilisation began preserving a formal account of its own past.");
}

function census(w, year) {
  const h = w.history;
  const population = (w.creatures || []).length;
  const eggs = (w.eggs || []).length;
  const settlements = (w.settlements || []).length;
  const generation = Math.max(1, ...(w.creatures || []).map(c => c.generation || 1));
  const previous = h.lastCensus || null;
  if (!previous || previous.population !== population || previous.settlements !== settlements || previous.generation !== generation) {
    addEvent(w, "census", "Recorded census", "The saved world contains " + population + " living Thronglets, " + eggs + " eggs, " + settlements + " settlements and a highest recorded generation of " + generation + ".", year);
  }
  h.lastCensus = { population, settlements, generation };
  h.lastCensusYear = year;
}

export function advanceCivilisationHistory(w, elapsedSeconds) {
  const h = ensureCivilisationHistory(w);
  if (!Number.isFinite(elapsedSeconds) || elapsedSeconds <= 0) return h;
  h.yearRemainder += Math.min(elapsedSeconds / YEAR_SECONDS, MAX_YEARS_PER_ADVANCE);
  let years = Math.min(MAX_YEARS_PER_ADVANCE, Math.floor(h.yearRemainder));
  if (!years) return h;
  h.yearRemainder -= years;
  for (let i = 0; i < years; i++) {
    h.year += 1;
    observeDevelopments(w, h.year);
    if (h.year % 10 === 0) census(w, h.year);
    if (h.year % 25 === 0) {
      const knowledge = Object.keys(w.science?.library || {}).length;
      const inventions = (w.inventions?.library || []).length;
      const traditions = Object.values(w.cultures || {}).reduce((n,c)=>n+(c.traditions || []).length,0);
      addEvent(w, "chronicle", "A new historical chapter is compiled", "By year " + h.year + ", the archive records " + knowledge + " shared areas of study, " + inventions + " inventions and " + traditions + " cultural traditions.", h.year);
    }
  }
  return h;
}

export function getCivilisationHistory(w) {
  return ensureCivilisationHistory(w);
}
