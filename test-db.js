import prisma from "./src/config/db.js";

console.log(await prisma.user.findMany());

await prisma.$disconnect();