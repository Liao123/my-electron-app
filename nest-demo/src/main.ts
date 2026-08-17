import "reflect-metadata";
import "dotenv/config";
import { NestFactory } from "@nestjs/core";

import { AppModule } from "./app.module";

// Nest 启动一个本地 HTTP 服务，方便前端或 Electron 通过接口调用 Agent。
async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  await app.listen(3000);
}

void bootstrap();
