import prisma from "./prisma";

async function main() {
  await prisma.reporter.createMany({
    data: [
      { name: "Alice Santoso", location: "Jakarta", available: true, ratePerMinute: 2000 },
      { name: "Budi Prasetyo", location: "Surabaya", available: true, ratePerMinute: 2000 },
      { name: "Citra Dewi", location: "Jakarta", available: true, ratePerMinute: 2500 },
      { name: "Dani Kurniawan", location: "Bandung", available: false, ratePerMinute: 2000 },
    ],
    skipDuplicates: true,
  });

  await prisma.editor.createMany({
    data: [
      { name: "Eka Putri", flatFee: 150000, available: true },
      { name: "Fajar Wibowo", flatFee: 175000, available: true },
      { name: "Gita Nuraini", flatFee: 150000, available: false },
    ],
    skipDuplicates: true,
  });

  console.log("Seed complete.");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
