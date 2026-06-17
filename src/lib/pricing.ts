export type Plan = {
  id: "STARTER" | "GROWTH" | "PRO";
  nameTh: string;
  nameEn: string;
  priceTHB: number;
  popular?: boolean;
  leadLimit: number | null;
  featuresTh: string[];
  featuresEn: string[];
};

// USD prices from the PRD converted to typical Thai Baht SaaS pricing.
export const PLANS: Plan[] = [
  {
    id: "STARTER",
    nameTh: "เริ่มต้น",
    nameEn: "Starter",
    priceTHB: 690,
    leadLimit: 500,
    featuresTh: ["500 ลีดต่อเดือน", "ข้อความ AI", "CRM พื้นฐาน", "ผู้ใช้ 1 คน"],
    featuresEn: ["500 leads/month", "AI messages", "Basic CRM", "1 user"],
  },
  {
    id: "GROWTH",
    nameTh: "เติบโต",
    nameEn: "Growth",
    priceTHB: 1790,
    popular: true,
    leadLimit: 5000,
    featuresTh: [
      "5,000 ลีดต่อเดือน",
      "AI ให้คะแนนลีด",
      "สรุปการขายประจำวัน",
      "ผู้ใช้สูงสุด 5 คน",
    ],
    featuresEn: [
      "5,000 leads/month",
      "AI lead scoring",
      "Daily AI Brief",
      "Up to 5 users",
    ],
  },
  {
    id: "PRO",
    nameTh: "โปร",
    nameEn: "Pro",
    priceTHB: 3590,
    leadLimit: null,
    featuresTh: [
      "ลีดไม่จำกัด",
      "เข้าถึงแบบทีม",
      "การวิเคราะห์ขั้นสูง",
      "ผู้ใช้ไม่จำกัด",
    ],
    featuresEn: [
      "Unlimited leads",
      "Team access",
      "Advanced analytics",
      "Unlimited users",
    ],
  },
];

export function planById(id: string) {
  return PLANS.find((p) => p.id === id) ?? PLANS[0];
}
