const { createApp } = require("./app");
const { config } = require("./config");
const { migrate } = require("./models/db");
const { seed } = require("./services/seedService");

async function main() {
  await migrate();
  await seed();
  const app = createApp();
  app.listen(config.port, () => {
    console.log(`Explain backend running on http://localhost:${config.port}`);
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
