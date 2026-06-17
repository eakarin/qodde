import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const email = "demo@qodde.co";
  await prisma.user.deleteMany({ where: { email } });

  const user = await prisma.user.create({
    data: {
      name: "Demo User",
      email,
      passwordHash: await bcrypt.hash("demo1234", 10),
      locale: "th",
    },
  });

  const workspace = await prisma.workspace.create({
    data: {
      name: "Demo Agency",
      ownerId: user.id,
      plan: "GROWTH",
      memberships: { create: { userId: user.id, role: "OWNER" } },
    },
  });

  const business = await prisma.business.create({
    data: {
      workspaceId: workspace.id,
      companyName: "Demo Agency",
      website: "https://demo-agency.co.th",
      industry: "เอเจนซี / การตลาด",
      description: "บริการการตลาดดิจิทัลและออกแบบเว็บไซต์สำหรับ SME",
    },
  });

  await prisma.icp.create({
    data: {
      businessId: business.id,
      summary: "ลูกค้าที่ดีที่สุดคือธุรกิจ SME ที่กำลังเติบโตและต้องการเพิ่มยอดขายออนไลน์",
      industries: JSON.stringify(["อีคอมเมิร์ซ / ค้าปลีก", "อาหารและเครื่องดื่ม", "สุขภาพและความงาม"]),
      companySizes: JSON.stringify(["พนักงาน 1-10 คน", "พนักงาน 11-50 คน"]),
      painPoints: JSON.stringify(["หาลูกค้าใหม่ได้ยาก", "ติดตามลูกค้าไม่สม่ำเสมอ"]),
      decisionMakers: JSON.stringify(["เจ้าของกิจการ / CEO", "ผู้จัดการการตลาด"]),
    },
  });

  const sample = [
    { companyName: "สยามอีคอมเมิร์ซ Group", industry: "อีคอมเมิร์ซ / ค้าปลีก", score: 88, status: "NEW", dealValue: 0 },
    { companyName: "บางกอกคาเฟ่ Studio", industry: "อาหารและเครื่องดื่ม", score: 76, status: "CONTACTED", dealValue: 0 },
    { companyName: "ไทยบิวตี้ Solutions", industry: "สุขภาพและความงาม", score: 71, status: "QUALIFIED", dealValue: 45000 },
    { companyName: "เจริญฟู้ด Trading", industry: "อาหารและเครื่องดื่ม", score: 64, status: "PROPOSAL_SENT", dealValue: 120000 },
    { companyName: "พรีเมียมช้อป Digital", industry: "อีคอมเมิร์ซ / ค้าปลีก", score: 92, status: "WON", dealValue: 89000 },
  ];

  for (const s of sample) {
    await prisma.lead.create({
      data: {
        workspaceId: workspace.id,
        companyName: s.companyName,
        industry: s.industry,
        website: "https://example.co.th",
        location: "กรุงเทพมหานคร",
        score: s.score,
        status: s.status,
        dealValue: s.dealValue,
      },
    });
  }

  console.log("✅ Seeded demo workspace. Login: demo@qodde.co / demo1234");
}

main().finally(() => prisma.$disconnect());
