// Placeholder contact details for the demo clinic. Swap in real ones before any real use.
export const CLINIC = {
  name: "Clinova Clinic",
  phone: "+91 00000 00000",
  address: "12 Demo Road, Sample Nagar",
  hours: "Mon to Sat, 9:00 to 13:00 and 15:00 to 18:00",
};
export const NATIONAL_EMERGENCY = "112"; // India's all-in-one emergency number
export const tel = (n: string) => `tel:${n.replace(/[^\d+]/g, "")}`;
