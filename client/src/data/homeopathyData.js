// src/data/homeopathyData.js

export const DOCTOR_INFO = {
  name: "Dr. Rashi Shrivastava",
  qualification: "B.H.M.S (Homeopathy)",
  regNo: "CCH / MP-H-2020-84912",
  council: "Central Council of Homeopathy (CCH), New Delhi",
  experience: "2+ Years Clinical Practice",
  clinicName: "Dr. Rashi's Holistic Homeo Clinic",
  clinicAddress: "Suite 204, Wellness Plaza, Main Road, Bhopal, MP - 462001",
  clinicTimings: "Mon – Sat: 10:00 AM – 1:30 PM & 4:30 PM – 7:30 PM (Sun Closed)",
  consultationFee: 200,
  phone: "+91 98765 43210",
  whatsapp: "+91 98765 43210",
  email: "dr.rashi.homeopathy@gmail.com",
  avatar: "/doctor-rashi.jpg",
  specializations: [
    "Chronic Skin Disorders & Eczema",
    "Hair Fall & Alopecia Areata",
    "PCOD / PCOS & Women's Hormonal Care",
    "Chronic Acidity, GERD & IBS",
    "Migraine & Stress-induced Headaches",
    "Childhood Asthma & Allergic Rhinitis",
    "Arthritis & Joint Pains",
  ],
};

export const HEALTH_CONCERNS = [
  { id: "skin", name: "Skin & Eczema", icon: "✨", desc: "Acne, Psoriasis, Eczema, Urticaria" },
  { id: "hair", name: "Hair Fall & Dandruff", icon: "💆", desc: "Alopecia, Thinning, Scalp Itching" },
  { id: "women", name: "PCOD & Hormonal Health", icon: "🌸", desc: "Irregular cycles, Thyroid, Mood swings" },
  { id: "digest", name: "Gastric & Acidity", icon: "🍃", desc: "IBS, Constipation, GERD, Bloating" },
  { id: "migraine", name: "Migraine & Headaches", icon: "🧠", desc: "Throbbing pain, Sinusitis, Stress" },
  { id: "immunity", name: "Child Immunity & Cold", icon: "🛡️", desc: "Recurrent tonsillitis, Allergies" },
  { id: "joints", name: "Joint & Muscular Pain", icon: "🦴", desc: "Cervical, Sciatica, Arthritis" },
  { id: "other", name: "General Consultation", icon: "🩺", desc: "Constitutional homeopathy analysis" },
];
