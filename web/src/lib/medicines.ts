// Mock catalog: synthetic demo data, not clinical guidance.
export type Medicine = {
  id: string;
  name: string;
  generic: string;
  form: "tablet" | "capsule" | "syrup";
  strengths: string[];
  class: string; // same class twice = duplicate therapy
  tags: string[]; // interaction tags
  allergyTags: string[]; // words in a patient's allergy list that rule this medicine out
  preset: { qty: number; frequency: "OD" | "BD" | "TDS" | "SOS"; timing: "AFTER_FOOD" | "BEFORE_FOOD" | "ANY"; days: number };
};

const m = (
  id: string, name: string, form: Medicine["form"], strengths: string[], cls: string,
  tags: string[], allergyTags: string[], preset: Medicine["preset"],
): Medicine => ({ id, name, generic: name.toLowerCase(), form, strengths, class: cls, tags, allergyTags, preset });

export const MEDICINES: Medicine[] = [
  m("paracetamol", "Paracetamol", "tablet", ["500 mg", "650 mg"], "analgesic", [], ["paracetamol", "acetaminophen"], { qty: 1, frequency: "TDS", timing: "AFTER_FOOD", days: 3 }),
  m("ibuprofen", "Ibuprofen", "tablet", ["200 mg", "400 mg"], "nsaid", ["nsaid"], ["nsaid", "ibuprofen"], { qty: 1, frequency: "TDS", timing: "AFTER_FOOD", days: 3 }),
  m("diclofenac", "Diclofenac", "tablet", ["50 mg"], "nsaid", ["nsaid"], ["nsaid", "diclofenac"], { qty: 1, frequency: "BD", timing: "AFTER_FOOD", days: 5 }),
  m("aspirin", "Aspirin", "tablet", ["75 mg", "150 mg"], "antiplatelet", ["nsaid", "antiplatelet"], ["aspirin", "nsaid", "salicylate"], { qty: 1, frequency: "OD", timing: "AFTER_FOOD", days: 30 }),
  m("amoxicillin", "Amoxicillin", "capsule", ["250 mg", "500 mg"], "penicillin-antibiotic", [], ["penicillin", "amoxicillin", "beta-lactam"], { qty: 1, frequency: "TDS", timing: "AFTER_FOOD", days: 5 }),
  m("azithromycin", "Azithromycin", "tablet", ["250 mg", "500 mg"], "macrolide-antibiotic", [], ["azithromycin", "macrolide"], { qty: 1, frequency: "OD", timing: "AFTER_FOOD", days: 3 }),
  m("cotrimoxazole", "Cotrimoxazole", "tablet", ["480 mg", "960 mg"], "sulfa-antibiotic", [], ["sulfa", "sulfonamide", "cotrimoxazole"], { qty: 1, frequency: "BD", timing: "AFTER_FOOD", days: 5 }),
  m("cetirizine", "Cetirizine", "tablet", ["5 mg", "10 mg"], "antihistamine", [], ["cetirizine"], { qty: 1, frequency: "OD", timing: "ANY", days: 5 }),
  m("pantoprazole", "Pantoprazole", "tablet", ["20 mg", "40 mg"], "ppi", [], ["pantoprazole"], { qty: 1, frequency: "OD", timing: "BEFORE_FOOD", days: 14 }),
  m("metformin", "Metformin", "tablet", ["500 mg", "850 mg"], "antidiabetic", [], ["metformin"], { qty: 1, frequency: "BD", timing: "AFTER_FOOD", days: 30 }),
  m("amlodipine", "Amlodipine", "tablet", ["2.5 mg", "5 mg", "10 mg"], "ccb", [], ["amlodipine"], { qty: 1, frequency: "OD", timing: "ANY", days: 30 }),
  m("enalapril", "Enalapril", "tablet", ["2.5 mg", "5 mg", "10 mg"], "ace-inhibitor", ["ace-inhibitor"], ["enalapril", "ace inhibitor"], { qty: 1, frequency: "OD", timing: "ANY", days: 30 }),
  m("atorvastatin", "Atorvastatin", "tablet", ["10 mg", "20 mg", "40 mg"], "statin", [], ["atorvastatin", "statin"], { qty: 1, frequency: "OD", timing: "ANY", days: 30 }),
  m("warfarin", "Warfarin", "tablet", ["1 mg", "2 mg", "5 mg"], "anticoagulant", ["anticoagulant"], ["warfarin"], { qty: 1, frequency: "OD", timing: "ANY", days: 30 }),
  m("dextromethorphan", "Cough syrup (Dextromethorphan)", "syrup", ["10 mg/5 ml"], "antitussive", [], ["dextromethorphan"], { qty: 5, frequency: "TDS", timing: "ANY", days: 5 }),
];

export const medicineById = (id: string) => MEDICINES.find((x) => x.id === id);
export const searchMedicines = (q: string) => {
  const s = q.trim().toLowerCase();
  return s ? MEDICINES.filter((x) => x.name.toLowerCase().includes(s) || x.class.includes(s)) : MEDICINES;
};
