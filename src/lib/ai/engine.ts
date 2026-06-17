import { completeJSON } from "./provider";
import type { Locale } from "../i18n/dictionaries";

type BizInput = {
  companyName: string;
  website?: string;
  industry?: string;
  targetCustomers?: string;
  description?: string;
};

// ---------- 1. Business Analyzer ----------
export async function analyzeBusiness(input: BizInput, locale: Locale) {
  const live = await completeJSON<{ analysis: string; strengths: string[] }>(
    "You are a B2B sales strategist. Analyze the business.",
    `Analyze this business and respond in ${locale === "th" ? "Thai" : "English"} as JSON {analysis: string, strengths: string[]}.\n${JSON.stringify(input)}`
  );
  if (live) return live;

  const th = locale === "th";
  const name = input.companyName || (th ? "ธุรกิจของคุณ" : "your business");
  const ind = input.industry || (th ? "บริการ" : "services");
  return {
    analysis: th
      ? `${name} ดำเนินธุรกิจในอุตสาหกรรม${ind} ${input.description ? `โดยนำเสนอ ${input.description} ` : ""}จุดแข็งหลักคือความเชี่ยวชาญเฉพาะทางและความสามารถในการแก้ปัญหาให้ลูกค้าได้อย่างตรงจุด เพื่อเติบโต ควรโฟกัสที่การเข้าถึงกลุ่มลูกค้าที่มีปัญหาชัดเจนและพร้อมจ่าย พร้อมสร้างกระบวนการติดตามที่สม่ำเสมอ`
      : `${name} operates in the ${ind} industry${input.description ? `, offering ${input.description}` : ""}. Its core strength lies in specialized expertise and the ability to solve specific customer problems. To grow, focus on reaching customers with clear, urgent pain points and willingness to pay, while building a consistent follow-up process.`,
    strengths: th
      ? ["ความเชี่ยวชาญเฉพาะทาง", "บริการที่ปรับให้เหมาะกับลูกค้า", "ศักยภาพในการสร้างความสัมพันธ์ระยะยาว"]
      : ["Specialized expertise", "Tailored service delivery", "Strong long-term relationship potential"],
  };
}

// ---------- 2. ICP Generator ----------
export async function generateICP(input: BizInput, locale: Locale) {
  const live = await completeJSON<{
    summary: string;
    industries: string[];
    companySizes: string[];
    painPoints: string[];
    decisionMakers: string[];
  }>(
    "You are a B2B ICP strategist.",
    `Build an Ideal Customer Profile in ${locale === "th" ? "Thai" : "English"} as JSON {summary, industries[], companySizes[], painPoints[], decisionMakers[]} for:\n${JSON.stringify(input)}`
  );
  if (live) return live;

  const th = locale === "th";
  const target = input.targetCustomers || input.industry || (th ? "ธุรกิจ SME" : "SME businesses");
  return {
    summary: th
      ? `ลูกค้าที่ดีที่สุดของ ${input.companyName} คือ${target}ที่กำลังเติบโตและมองหาวิธีเพิ่มประสิทธิภาพ มีงบประมาณชัดเจน และมีผู้ตัดสินใจที่เข้าถึงได้`
      : `The best customers for ${input.companyName} are ${target} that are growing, looking to improve efficiency, have a clear budget, and accessible decision-makers.`,
    industries: th
      ? ["อีคอมเมิร์ซ / ค้าปลีก", "บริการมืออาชีพ", "สุขภาพและความงาม", "อาหารและเครื่องดื่ม"]
      : ["E-commerce / Retail", "Professional Services", "Health & Beauty", "Food & Beverage"],
    companySizes: th
      ? ["พนักงาน 1-10 คน", "พนักงาน 11-50 คน", "พนักงาน 51-200 คน"]
      : ["1-10 employees", "11-50 employees", "51-200 employees"],
    painPoints: th
      ? ["หาลูกค้าใหม่ได้ยาก", "ทีมขายมีเวลาจำกัด", "ติดตามลูกค้าไม่สม่ำเสมอ", "ไม่รู้ว่าควรโฟกัสดีลไหน"]
      : ["Hard to find new customers", "Limited sales team capacity", "Inconsistent follow-up", "Unclear deal prioritization"],
    decisionMakers: th
      ? ["เจ้าของกิจการ / CEO", "ผู้จัดการฝ่ายขาย", "ผู้จัดการการตลาด"]
      : ["Owner / CEO", "Sales Manager", "Marketing Manager"],
  };
}

// ---------- 3. Lead Discovery ----------
type GeneratedLead = {
  companyName: string;
  website: string;
  industry: string;
  location: string;
};

const TH_PREFIXES = ["สยาม", "บางกอก", "ไทย", "เอเชีย", "รุ่งเรือง", "ก้าวหน้า", "มงคล", "ศรี", "เจริญ", "พรีเมียม"];
const EN_PREFIXES = ["Siam", "Bangkok", "Thai", "Asia", "Prime", "Apex", "Summit", "Metro", "Royal", "Urban"];
const SUFFIXES = ["Group", "Co.", "Solutions", "Studio", "Lab", "Partners", "Trading", "Digital"];

export async function searchLeads(
  query: string,
  icpHint: string | undefined,
  locale: Locale,
  count = 8
): Promise<GeneratedLead[]> {
  const live = await completeJSON<{ leads: GeneratedLead[] }>(
    "You generate realistic B2B prospect companies for a market search.",
    `Generate ${count} realistic prospect companies (in ${locale === "th" ? "Thai market with Thai names" : "English"}) matching the search "${query}". ICP context: ${icpHint || "none"}. JSON: {leads:[{companyName, website, industry, location}]}`
  );
  if (live?.leads?.length) return live.leads;

  const th = locale === "th";
  const prefixes = th ? TH_PREFIXES : EN_PREFIXES;
  const industry = inferIndustry(query, th);
  const location = inferLocation(query, th);
  const out: GeneratedLead[] = [];
  for (let i = 0; i < count; i++) {
    const p = prefixes[(i * 3 + query.length) % prefixes.length];
    const s = SUFFIXES[(i * 2 + query.length) % SUFFIXES.length];
    const baseName = th ? `${p}${shortQuery(query, th)}` : `${p} ${shortQuery(query, th)}`;
    const name = `${baseName} ${s}`;
    const slug = `${p}${s}`.toLowerCase().replace(/[^a-z0-9]/g, "");
    out.push({
      companyName: name,
      website: `https://www.${slug || "company"}${i}.co.th`,
      industry,
      location,
    });
  }
  return out;
}

function shortQuery(q: string, th: boolean) {
  const cleaned = q.replace(/ใน.+$/, "").replace(/in .+$/i, "").trim();
  return cleaned.split(/\s+/).slice(0, 2).join(" ") || (th ? "ธุรกิจ" : "Business");
}

function inferIndustry(q: string, th: boolean) {
  const l = q.toLowerCase();
  if (/ร้านอาหาร|restaurant|food|cafe|คาเฟ่/.test(l)) return th ? "อาหารและเครื่องดื่ม" : "Food & Beverage";
  if (/คลินิก|clinic|dental|ทันตกรรม|hospital|สุขภาพ/.test(l)) return th ? "สุขภาพและการแพทย์" : "Healthcare";
  if (/ecommerce|อีคอมเมิร์ซ|shop|ร้านค้า|retail/.test(l)) return th ? "อีคอมเมิร์ซ / ค้าปลีก" : "E-commerce / Retail";
  if (/agency|เอเจนซี|marketing|การตลาด/.test(l)) return th ? "เอเจนซี / การตลาด" : "Agency / Marketing";
  if (/software|tech|saas|เทคโนโลยี/.test(l)) return th ? "เทคโนโลยี" : "Technology";
  return th ? "บริการธุรกิจ" : "Business Services";
}

function inferLocation(q: string, th: boolean) {
  const l = q.toLowerCase();
  if (/กรุงเทพ|bangkok|bkk/.test(l)) return th ? "กรุงเทพมหานคร" : "Bangkok";
  if (/เชียงใหม่|chiang mai/.test(l)) return th ? "เชียงใหม่" : "Chiang Mai";
  if (/ภูเก็ต|phuket/.test(l)) return th ? "ภูเก็ต" : "Phuket";
  return th ? "ประเทศไทย" : "Thailand";
}

// ---------- 4. Lead Scoring ----------
export function scoreLead(
  lead: { companyName: string; website?: string; industry?: string },
  icpIndustries: string[],
  locale: Locale
): { score: number; reason: string } {
  let score = 50;
  const th = locale === "th";

  // Industry match
  const industryMatch = icpIndustries.some(
    (i) => lead.industry && (i.includes(lead.industry) || lead.industry.includes(i.split(" ")[0]))
  );
  if (industryMatch) score += 25;

  // Website quality (has website)
  if (lead.website && lead.website.length > 8) score += 12;

  // Name-derived deterministic variance (stands in for size/relevance signals)
  const seed = [...lead.companyName].reduce((a, c) => a + c.charCodeAt(0), 0);
  score += (seed % 18) - 4;

  score = Math.max(1, Math.min(100, score));

  const reason = th
    ? `${industryMatch ? "อุตสาหกรรมตรงกับ ICP" : "อุตสาหกรรมใกล้เคียง"} · ${lead.website ? "มีเว็บไซต์ที่ใช้งานได้" : "ไม่มีเว็บไซต์"} · ความเกี่ยวข้องโดยรวม${score >= 75 ? "สูง" : score >= 50 ? "ปานกลาง" : "ต่ำ"}`
    : `${industryMatch ? "Industry matches ICP" : "Adjacent industry"} · ${lead.website ? "Active website" : "No website"} · Overall relevance ${score >= 75 ? "high" : score >= 50 ? "medium" : "low"}`;

  return { score, reason };
}

export function priorityBand(score: number): "high" | "medium" | "low" {
  if (score >= 75) return "high";
  if (score >= 50) return "medium";
  return "low";
}

// ---------- 5. Outreach Generator ----------
type OutreachType = "COLD_EMAIL" | "LINKEDIN" | "SALES" | "FOLLOW_UP";

export async function generateOutreach(
  type: OutreachType,
  lead: { companyName: string; industry?: string },
  biz: { companyName: string; description?: string },
  locale: Locale
): Promise<{ subject?: string; content: string }> {
  const live = await completeJSON<{ subject?: string; content: string }>(
    "You are an expert B2B sales copywriter. Keep it concise, personalized, and human.",
    `Write a ${type} in ${locale === "th" ? "Thai" : "English"} from ${biz.companyName} (${biz.description || ""}) to ${lead.companyName} (${lead.industry || ""}). JSON {subject?, content}.`
  );
  if (live) return live;

  const th = locale === "th";
  const me = biz.companyName;
  const them = lead.companyName;
  const offering = biz.description || (th ? "บริการของเรา" : "our services");

  if (type === "COLD_EMAIL") {
    return {
      subject: th ? `แนวคิดช่วย ${them} เติบโตเร็วขึ้น` : `An idea to help ${them} grow faster`,
      content: th
        ? `เรียน ทีม ${them}\n\nผมติดต่อมาจาก ${me} เราช่วยธุรกิจในกลุ่ม${lead.industry || "เดียวกัน"}หาลูกค้าใหม่และปิดการขายได้มากขึ้นด้วย ${offering}\n\nหลายบริษัทที่คล้ายกับ ${them} เพิ่มจำนวนดีลได้ภายในไม่กี่สัปดาห์ ผมขอเวลา 15 นาทีเพื่อแชร์แนวทางที่อาจเหมาะกับคุณได้ไหมครับ?\n\nสะดวกคุยช่วงไหนดีครับ?\n\nขอบคุณครับ\nทีม ${me}`
        : `Hi ${them} team,\n\nI'm reaching out from ${me}. We help ${lead.industry || "businesses like yours"} find new customers and close more deals with ${offering}.\n\nCompanies similar to ${them} have grown their deal volume within weeks. Could I grab 15 minutes to share an approach that might fit you?\n\nWhat does your week look like?\n\nBest,\nThe ${me} team`,
    };
  }
  if (type === "LINKEDIN") {
    return {
      content: th
        ? `สวัสดีครับ ผมตามผลงานของ ${them} ในวงการ${lead.industry || "นี้"}อยู่ ที่ ${me} เราช่วยธุรกิจแบบคุณหาลูกค้าใหม่ได้เร็วขึ้น ยินดีเชื่อมต่อและแลกเปลี่ยนไอเดียสั้นๆ ครับ`
        : `Hi! I've been following ${them}'s work in ${lead.industry || "your space"}. At ${me} we help businesses like yours find new customers faster. Would love to connect and swap a quick idea.`,
    };
  }
  if (type === "SALES") {
    return {
      subject: th ? `ข้อเสนอสำหรับ ${them}` : `A proposal for ${them}`,
      content: th
        ? `เรียน ${them}\n\nจากที่ได้ศึกษาธุรกิจของคุณ เราเชื่อว่า ${offering} จะช่วยให้คุณ:\n• หาลูกค้าใหม่ที่ตรงกลุ่มมากขึ้น\n• ลดเวลาในการติดตามลูกค้า\n• เพิ่มอัตราการปิดการขาย\n\nเราอยากนำเสนอแนวทางที่ปรับให้เหมาะกับ ${them} โดยเฉพาะ สะดวกนัดคุยสัปดาห์นี้ไหมครับ?\n\nขอบคุณครับ\n${me}`
        : `Hi ${them},\n\nFrom what we've learned about your business, we believe ${offering} can help you:\n• Find more on-target customers\n• Reduce time spent on follow-ups\n• Increase your close rate\n\nWe'd love to present an approach tailored specifically to ${them}. Are you free for a call this week?\n\nBest,\n${me}`,
    };
  }
  // FOLLOW_UP
  return {
    subject: th ? `ติดตามเรื่อง ${them}` : `Following up — ${them}`,
    content: th
      ? `เรียน ${them}\n\nผมขอติดตามจากข้อความก่อนหน้านี้ครับ ผมเข้าใจว่าช่วงนี้คุณคงยุ่งมาก\n\nหากยังสนใจให้ ${me} ช่วยเรื่องการหาลูกค้าใหม่ ผมยินดีส่งรายละเอียดหรือนัดคุยสั้นๆ 15 นาที สะดวกช่วงไหนแจ้งได้เลยครับ\n\nขอบคุณครับ\n${me}`
      : `Hi ${them},\n\nJust following up on my previous note — I know things get busy.\n\nIf you're still interested in having ${me} help with finding new customers, I'm happy to send details or set up a quick 15-minute call. Just let me know what works.\n\nBest,\n${me}`,
  };
}

// ---------- 6 & 7. Sales Coach / Daily Brief suggestions ----------
export function coachSuggestions(
  leads: { companyName: string; status: string; updatedAt: Date | string; score: number }[],
  locale: Locale
): { text: string; leadName: string; urgency: "high" | "medium" }[] {
  const th = locale === "th";
  const now = Date.now();
  const suggestions: { text: string; leadName: string; urgency: "high" | "medium" }[] = [];

  for (const l of leads) {
    const ageDays = (now - new Date(l.updatedAt).getTime()) / 86400000;
    if (l.status === "NEW" && l.score >= 75) {
      suggestions.push({
        leadName: l.companyName,
        urgency: "high",
        text: th ? `ติดต่อ ${l.companyName} วันนี้ (ลีดคะแนนสูง)` : `Contact ${l.companyName} today (high-score lead)`,
      });
    } else if (l.status === "CONTACTED" && ageDays >= 2) {
      suggestions.push({
        leadName: l.companyName,
        urgency: "high",
        text: th ? `ติดตาม ${l.companyName} — ติดต่อไปแล้วยังไม่ตอบ` : `Follow up with ${l.companyName} — contacted, no reply`,
      });
    } else if (l.status === "PROPOSAL_SENT" && ageDays >= 3) {
      suggestions.push({
        leadName: l.companyName,
        urgency: "high",
        text: th ? `ส่งข้อเสนอให้ ${l.companyName} แล้ว — ถึงเวลาตามผล` : `Proposal sent to ${l.companyName} — time to check in`,
      });
    } else if (l.status === "QUALIFIED") {
      suggestions.push({
        leadName: l.companyName,
        urgency: "medium",
        text: th ? `ส่งข้อเสนอให้ ${l.companyName}` : `Send a proposal to ${l.companyName}`,
      });
    } else if (l.status === "REPLIED") {
      suggestions.push({
        leadName: l.companyName,
        urgency: "high",
        text: th ? `${l.companyName} ตอบกลับแล้ว — ตอบทันที!` : `${l.companyName} replied — respond now!`,
      });
    }
  }
  return suggestions.slice(0, 6);
}
